// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer, Option } from "effect";
import { Digest } from "effect/crypto";
import { cacheSuccessful } from "@/lib/cache";
import { machineDocumentResponse, TEXT_ENCODER } from "./machine-documents";
import { unavailableMachineDocumentResponder } from "@/features/unavailable-fallback/domain/machine-document";
import { UnavailableFallback } from "@/features/unavailable-fallback/services/unavailable-fallback";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { DataBackedMachineDocumentIdentity, MachineDocumentIdentity, MachineDocumentResponder, NotFoundDocument } from "./machine-documents";
import type { UnavailableMachineDocumentFallback } from "@/features/unavailable-fallback/domain/models";

type RecoveryKey = {
  readonly kind: DataBackedMachineDocumentIdentity["kind"];
  readonly outcome: "notFound" | "unavailable";
  readonly contentLocation: Option.Option<string>;
};

// constants
const RESPONSE_CAPACITY = 100;

// Recovery cache keys exclude the body so cache hits do not re-read or re-encode fallback content
const recoveryCacheKey = ({ kind, outcome, contentLocation }: RecoveryKey) => `${kind}:${outcome}:${Option.getOrElse(contentLocation, () => "")}`;

// Owns successful body caching, response preparation and required-data recovery for the runtime lifetime
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;
    const unavailableFallback = yield* UnavailableFallback;
    // Recovery keys name dynamic URLs, so bound the prepared envelopes and evict the least recently used location first;
    // document kinds and outcomes at one location need distinct envelopes
    const recoveryResponses = yield* Cache.make<string, MachineDocumentResponder>({
      // Every recovery entry is written with Cache.set before any read, so the lookup is unreachable
      lookup: (key: string) => Effect.die(`MachineDocumentCache: unprepared recovery cache key ${key}`),
      capacity: RESPONSE_CAPACITY,
    });
    // Reuse the prepared envelope per key; on a miss build it once and store it, so repeated recovery never re-reads or re-encodes the body
    const prepareRecovery = Effect.fnUntraced(function* (key: string, buildResponder: () => MachineDocumentResponder) {
      const cached = yield* Cache.getOption(recoveryResponses, key);
      return yield* Option.match(cached, {
        onSome: (responder) => Effect.succeed(responder),
        onNone: () => {
          const responder = buildResponder();
          return Cache.set(recoveryResponses, key, responder).pipe(Effect.as(responder));
        },
      });
    });

    const prepareUnavailableRecovery = Effect.fnUntraced(function* (fallback: UnavailableMachineDocumentFallback) {
      const key = recoveryCacheKey({
        kind: fallback.identity.kind,
        outcome: "unavailable",
        contentLocation: Option.some(fallback.identity.contentLocation),
      });
      return yield* prepareRecovery(key, () => unavailableMachineDocumentResponder(fallback));
    });

    const prepareNotFoundRecovery = Effect.fnUntraced(function* (document: NotFoundDocument) {
      const key = recoveryCacheKey({
        kind: document.kind,
        outcome: "notFound",
        contentLocation: Option.fromNullishOr(document.contentLocation),
      });
      return yield* prepareRecovery(key, () => machineDocumentResponse(document));
    });

    const prepareResponse = Effect.fnUntraced(function* (text: string, identity: MachineDocumentIdentity) {
      const body = TEXT_ENCODER.encode(text);
      const hash = yield* digest.digestHex(Digest.sha256, body);
      return machineDocumentResponse({ ...identity, body, etag: `"${hash}"`, outcome: "ok" });
    });

    const recoverUnavailable = <R>(
      response: Effect.Effect<MachineDocumentResponder, RequiredDataError, R>,
      fallback: () => UnavailableMachineDocumentFallback
    ): Effect.Effect<MachineDocumentResponder, never, R> =>
      unavailableFallback.recoverMachineDocument(response, (error) =>
        Effect.gen(function* () {
          const fallbackInput = fallback();
          yield* Effect.logError(`[${fallbackInput.identity.contentLocation}]: ${error.message}`);
          return yield* prepareUnavailableRecovery(fallbackInput);
        })
      );

    const serveFixed = Effect.fnUntraced(function* (text: string, identity: MachineDocumentIdentity) {
      const responder = yield* prepareResponse(text, identity);
      return (request: Request) => Effect.sync(() => responder(request));
    });

    const serveCached = Effect.fnUntraced(function* <A, R>(
      source: Effect.Effect<A, RequiredDataError, R>,
      render: (value: A) => string,
      identity: DataBackedMachineDocumentIdentity,
      unavailableBody: string
    ) {
      const response = yield* cacheSuccessful(
        source.pipe(
          Effect.map(render),
          Effect.flatMap((text) => prepareResponse(text, identity))
        )
      );

      // The fallback envelope is prepared once here; requests only select their fresh Response
      const recovered = recoverUnavailable(response, () => ({ identity, body: unavailableBody }));

      return (request: Request) => Effect.map(recovered, (responder) => responder(request));
    });

    const serveKeyed = Effect.fnUntraced(function* <Key, A, R>(
      source: (key: Key) => Effect.Effect<Option.Option<A>, RequiredDataError, R>,
      render: (value: A) => { readonly text: string; readonly identity: DataBackedMachineDocumentIdentity },
      unavailable: (key: Key) => UnavailableMachineDocumentFallback,
      notFound: (key: Key) => NotFoundDocument
    ) {
      const responses = yield* Cache.makeWith(
        Effect.fnUntraced(function* (key: Key) {
          const value = yield* source(key);
          return yield* Option.match(value, {
            onNone: () => Effect.succeed(Option.none<MachineDocumentResponder>()),
            onSome: (a) => {
              const { text, identity } = render(a);
              return Effect.asSome(prepareResponse(text, identity));
            },
          });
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
            onNone: () => prepareNotFoundRecovery(notFound(key)),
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
