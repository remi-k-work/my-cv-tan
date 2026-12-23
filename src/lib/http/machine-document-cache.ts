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

// Recovery cache keys exclude the body so cache hits do not re-read or re-encode fallback content.
// String keys use Effect's built-in Hash.string and structural equality, so no custom Equal/Hash wrapper is needed.
// A side table holds the document for each key so Cache.make's lookup can rebuild the response on a miss.
const recoveryCacheKey = (document: RecoveryDocument) => `${document.kind}:${document.outcome}:${document.contentLocation ?? ""}`;

// constants
import { TEXT_ENCODER } from "./machine-documents";

const RESPONSE_CAPACITY = 100;

// Owns successful body caching, response preparation and required-data recovery for the runtime lifetime
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;
    // Side table: cache key string -> RecoveryDocument, so the Cache.make lookup can rebuild the response
    const recoveryDocs = new Map<string, RecoveryDocument>();
    // Bound arbitrary dynamic URLs during recovery; document kinds and outcomes at one location need distinct envelopes
    const recoveryResponses = yield* Cache.make<string, MachineDocumentResponder>({
      lookup: (key: string) =>
        Effect.sync(() => {
          const document = recoveryDocs.get(key);
          if (!document) throw new Error(`Missing recovery document for cache key ${key}`);
          return machineDocumentResponse(document);
        }),
      capacity: RESPONSE_CAPACITY,
    });
    const prepareRecovery = (document: RecoveryDocument) => {
      recoveryDocs.set(recoveryCacheKey(document), document);
      return Cache.get(recoveryResponses, recoveryCacheKey(document));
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
    // from one shared source rather than repeating the same document construction.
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
