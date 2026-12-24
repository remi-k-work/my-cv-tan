// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer, Option, pipe } from "effect";
import { Digest } from "effect/crypto";
import { cacheSuccessful } from "@/lib/cache";
import { machineDocumentResponse } from "./machine-documents";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentIdentity, MachineDocumentResponder, NotFoundDocument, UnavailableDocument } from "./machine-documents";

type DataBackedIdentity = MachineDocumentIdentity & { readonly kind: UnavailableDocument["kind"] };
type RecoveryDocument = UnavailableDocument | NotFoundDocument;

// Recovery cache keys exclude the body so cache hits do not re-read or re-encode fallback content
const recoveryCacheKey = (document: RecoveryDocument) =>
  `${document.kind}:${document.outcome}:${Option.getOrElse(Option.fromNullishOr(document.contentLocation), () => "")}`;

// constants
import { TEXT_ENCODER } from "./machine-documents";

const RESPONSE_CAPACITY = 100;

// Owns successful body caching, response preparation and required-data recovery for the runtime lifetime
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;
    // Recovery keys name dynamic URLs, so bound the prepared envelopes and evict the least recently used location first;
    // document kinds and outcomes at one location need distinct envelopes
    const recoveryResponses = yield* Cache.make<string, MachineDocumentResponder>({
      // Every recovery entry is written with Cache.set before any read, so the lookup is unreachable
      lookup: (key: string) => Effect.die(`MachineDocumentCache: unprepared recovery cache key ${key}`),
      capacity: RESPONSE_CAPACITY,
    });
    // Reuse the prepared envelope per key; on a miss build it once and store it, so repeated recovery never re-reads or re-encodes the body
    const prepareRecovery = (document: RecoveryDocument) => {
      const key = recoveryCacheKey(document);
      return Cache.getOption(recoveryResponses, key).pipe(
        Effect.flatMap(
          Option.match({
            onSome: (responder) => Effect.succeed(responder),
            onNone: () => {
              const responder = machineDocumentResponse(document);
              return Cache.set(recoveryResponses, key, responder).pipe(Effect.as(responder));
            },
          })
        )
      );
    };

    const prepareResponse = Effect.fnUntraced(function* (text: string, identity: MachineDocumentIdentity) {
      const body = TEXT_ENCODER.encode(text);
      const hash = yield* digest.digestHex(Digest.sha256, body);
      return machineDocumentResponse({ ...identity, body, etag: `"${hash}"`, outcome: "ok" });
    });

    const recoverUnavailable = <R>(
      response: Effect.Effect<MachineDocumentResponder, RequiredDataError, R>,
      fallback: () => RecoveryDocument
    ): Effect.Effect<MachineDocumentResponder, never, R> =>
      response.pipe(
        Effect.catchTag(
          "RequiredDataError",
          Effect.fnUntraced(function* (error) {
            const unavailable = fallback();
            yield* Effect.logError(`[${unavailable.contentLocation}]: ${error.message}`);
            return yield* prepareRecovery(unavailable);
          })
        )
      );

    const serveFixed = Effect.fnUntraced(function* (text: string, identity: MachineDocumentIdentity) {
      const responder = yield* prepareResponse(text, identity);
      return (request: Request) => Effect.sync(() => responder(request));
    });

    // Builds the per-key Unavailable/NotFound recovery envelope used by both
    // fixed-location handlers and keyed handlers, so each handler composes recovery
    // from one shared source rather than repeating the same document construction
    const buildFallback = (kind: "twin" | "aiIndex" | "sitemap", contentLocation: string, makeBody: () => string): UnavailableDocument => ({
      kind,
      outcome: "unavailable",
      contentLocation,
      body: makeBody(),
    });

    const serveCached = Effect.fnUntraced(function* <A, R>(
      source: Effect.Effect<A, RequiredDataError, R>,
      render: (value: A) => string,
      identity: DataBackedIdentity,
      unavailableBody: string
    ) {
      const response = yield* cacheSuccessful(
        source.pipe(
          Effect.map(render),
          Effect.flatMap((text) => prepareResponse(text, identity))
        )
      );
      const fallback = buildFallback(identity.kind, identity.contentLocation, () => unavailableBody);
      // Fixed-location handlers compose recovery once; requests only select their fresh Response
      const recovered = recoverUnavailable(response, () => fallback);
      return (request: Request) => Effect.map(recovered, (responder) => responder(request));
    });

    const serveKeyed = Effect.fnUntraced(function* <Key, A, R>(
      source: (key: Key) => Effect.Effect<Option.Option<A>, RequiredDataError, R>,
      render: (value: A) => { readonly text: string; readonly identity: DataBackedIdentity },
      unavailable: (key: Key) => UnavailableDocument,
      notFound: (key: Key) => NotFoundDocument
    ) {
      const responses = yield* Cache.makeWith(
        Effect.fnUntraced(function* (key: Key) {
          const value = yield* source(key);
          return yield* pipe(
            value,
            Option.match({
              onNone: () => Effect.succeed(Option.none<MachineDocumentResponder>()),
              onSome: (a) => {
                const { text, identity } = render(a);
                return Effect.asSome(prepareResponse(text, identity));
              },
            })
          );
        }),
        {
          capacity: RESPONSE_CAPACITY,
          timeToLive: (exit) =>
            Exit.match(exit, {
              onSuccess: (option) =>
                Option.match(option, {
                  onSome: () => Duration.infinity,
                  onNone: () => Duration.zero,
                }),
              onFailure: () => Duration.zero,
            }),
        }
      );

      return (key: Key, request: Request) => {
        const response = Effect.flatMap(
          Cache.get(responses, key),
          Option.match({
            onNone: () => prepareRecovery(notFound(key)),
            onSome: Effect.succeed,
          })
        );
        return Effect.map(
          recoverUnavailable(response, () => unavailable(key)),
          (responder) => responder(request)
        );
      };
    });

    return { serveFixed, serveCached, serveKeyed } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Digest.layerWebCrypto));
}
