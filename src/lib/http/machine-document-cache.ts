// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer, Option } from "effect";
import { Digest } from "effect/crypto";
import { cacheSuccessful } from "@/lib/cache";
import { machineDocumentResponse } from "./machine-documents";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentIdentity, MachineDocumentResponder, UnavailableDocument } from "./machine-documents";

type MachineDocumentHandler<R = never> = (request: Request) => Effect.Effect<Response, never, R>;
type DataBackedIdentity = MachineDocumentIdentity & { readonly kind: UnavailableDocument["kind"] };

// constants
const TEXT_ENCODER = new TextEncoder();
const RESPONSE_CAPACITY = 100;

// Owns successful body caching, response preparation and required-data recovery for the runtime lifetime
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;
    // Bound arbitrary dynamic URLs during an outage; cache hits keep recently used fallbacks resident
    const fallbackResponses = new Map<string, MachineDocumentResponder>();
    const prepareFallback = (fallback: UnavailableDocument): MachineDocumentResponder => {
      const cached = fallbackResponses.get(fallback.contentLocation);
      if (cached !== undefined) {
        fallbackResponses.delete(fallback.contentLocation);
        fallbackResponses.set(fallback.contentLocation, cached);
        return cached;
      }

      const prepared = machineDocumentResponse(fallback);
      if (fallbackResponses.size === RESPONSE_CAPACITY) {
        const oldest = fallbackResponses.keys().next().value;
        if (oldest !== undefined) fallbackResponses.delete(oldest);
      }
      fallbackResponses.set(fallback.contentLocation, prepared);
      return prepared;
    };

    const prepareResponse = (text: string, identity: MachineDocumentIdentity): Effect.Effect<MachineDocumentResponder> => {
      const body = TEXT_ENCODER.encode(text);
      return Effect.map(digest.digestHex(Digest.sha256, body), (hash) => machineDocumentResponse({ ...identity, body, etag: `"${hash}"`, outcome: "ok" }));
    };

    const serve = <R>(
      response: Effect.Effect<MachineDocumentResponder, RequiredDataError, R>,
      fallback: () => UnavailableDocument,
      request: Request
    ): Effect.Effect<Response, never, R> =>
      response.pipe(
        Effect.map((respond) => respond(request)),
        Effect.catchTag("RequiredDataError", (error) =>
          Effect.gen(function* () {
            const unavailable = fallback();
            yield* Effect.logError(`[${unavailable.contentLocation}]: ${error.message}`);
            return prepareFallback(unavailable)(request);
          })
        )
      );

    const serveFixed = (text: string, identity: MachineDocumentIdentity): Effect.Effect<MachineDocumentHandler> =>
      Effect.map(prepareResponse(text, identity), (respond) => (request) => Effect.sync(() => respond(request)));

    const serveCached = <A, R>(
      source: Effect.Effect<A, RequiredDataError, R>,
      render: (value: A) => string,
      identity: DataBackedIdentity,
      unavailableBody: string
    ): Effect.Effect<MachineDocumentHandler<R>> =>
      Effect.map(
        cacheSuccessful(
          source.pipe(
            Effect.map(render),
            Effect.flatMap((text) => prepareResponse(text, identity))
          )
        ),
        (response) => {
          const fallback: UnavailableDocument = {
            kind: identity.kind,
            outcome: "unavailable",
            body: unavailableBody,
            contentLocation: identity.contentLocation,
          };
          return (request) => serve(response, () => fallback, request);
        }
      );

    const serveKeyed = <Key, A, R>(
      source: (key: Key) => Effect.Effect<Option.Option<A>, RequiredDataError, R>,
      render: (value: A) => { readonly text: string; readonly identity: DataBackedIdentity },
      fallback: (key: Key) => UnavailableDocument,
      notFound: MachineDocumentResponder
    ): Effect.Effect<(key: Key) => MachineDocumentHandler<R>> =>
      Effect.map(
        Cache.makeWith(
          (key: Key) =>
            Effect.flatMap(
              source(key),
              Option.match({
                onNone: () => Effect.succeedNone,
                onSome: (value) => {
                  const { text, identity } = render(value);
                  return Effect.asSome(prepareResponse(text, identity));
                },
              })
            ),
          {
            capacity: RESPONSE_CAPACITY,
            timeToLive: (exit) => (Exit.isSuccess(exit) && Option.isSome(exit.value) ? Duration.infinity : Duration.zero),
            requireServicesAt: "lookup",
          }
        ),
        (responses) => (key) => {
          const response = Effect.map(
            Cache.get(responses, key),
            Option.match({
              onNone: () => (request: Request) => notFound(request, fallback(key).contentLocation),
              onSome: (respond) => respond,
            })
          );
          return (request) => serve(response, () => fallback(key), request);
        }
      );

    return { serveFixed, serveCached, serveKeyed } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Digest.layerWebCrypto));
}
