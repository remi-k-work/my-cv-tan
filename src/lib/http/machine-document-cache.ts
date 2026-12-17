// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer, Option } from "effect";
import { Digest } from "effect/crypto";
import { cacheSuccessful } from "@/lib/cache";
import { machineDocumentResponse, TEXT_ENCODER } from "./machine-documents";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentIdentity, MachineDocumentResponder, NotFoundDocument, UnavailableDocument } from "./machine-documents";

type MachineDocumentHandler<R = never> = (request: Request) => Effect.Effect<Response, never, R>;
type DataBackedIdentity = MachineDocumentIdentity & { readonly kind: UnavailableDocument["kind"] };

// constants
const RESPONSE_CAPACITY = 100;

// Owns successful body caching, response preparation and required-data recovery for the runtime lifetime
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;
    // Bound arbitrary dynamic URLs during recovery; outcomes at one location need distinct envelopes
    const recoveryResponses = new Map<string, MachineDocumentResponder>();
    const prepareRecovery = (document: UnavailableDocument | NotFoundDocument): MachineDocumentResponder => {
      const key = `${document.outcome}:${document.contentLocation ?? ""}`;
      const cached = recoveryResponses.get(key);
      if (cached !== undefined) {
        recoveryResponses.delete(key);
        recoveryResponses.set(key, cached);
        return cached;
      }

      const prepared = machineDocumentResponse(document);
      if (recoveryResponses.size === RESPONSE_CAPACITY) {
        const oldest = recoveryResponses.keys().next().value;
        if (oldest !== undefined) recoveryResponses.delete(oldest);
      }
      recoveryResponses.set(key, prepared);
      return prepared;
    };

    const prepareResponse = (text: string, identity: MachineDocumentIdentity): Effect.Effect<MachineDocumentResponder> => {
      const body = TEXT_ENCODER.encode(text);
      return Effect.map(digest.digestHex(Digest.sha256, body), (hash) => machineDocumentResponse({ ...identity, body, etag: `"${hash}"`, outcome: "ok" }));
    };

    const recoverUnavailable = <R>(
      response: Effect.Effect<MachineDocumentResponder, RequiredDataError, R>,
      fallback: () => UnavailableDocument
    ): Effect.Effect<MachineDocumentResponder, never, R> =>
      response.pipe(
        Effect.catchTag("RequiredDataError", (error) =>
          Effect.gen(function* () {
            const unavailable = fallback();
            yield* Effect.logError(`[${unavailable.contentLocation}]: ${error.message}`);
            return prepareRecovery(unavailable);
          })
        )
      );

    const respond = <R>(response: Effect.Effect<MachineDocumentResponder, never, R>, request: Request): Effect.Effect<Response, never, R> =>
      Effect.map(response, (responder) => responder(request));

    const serveFixed = (text: string, identity: MachineDocumentIdentity): Effect.Effect<MachineDocumentHandler> =>
      Effect.map(prepareResponse(text, identity), (responder) => (request) => Effect.sync(() => responder(request)));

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
          // Fixed-location handlers compose recovery once; requests only select their fresh Response
          const recovered = recoverUnavailable(response, () => fallback);
          return (request) => respond(recovered, request);
        }
      );

    const serveKeyed = <Key, A, R>(
      source: (key: Key) => Effect.Effect<Option.Option<A>, RequiredDataError, R>,
      render: (value: A) => { readonly text: string; readonly identity: DataBackedIdentity },
      unavailable: (key: Key) => UnavailableDocument,
      notFound: (key: Key) => NotFoundDocument
    ): Effect.Effect<(key: Key, request: Request) => Effect.Effect<Response, never, R>> =>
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
        (responses) => (key, request) => {
          const response = Effect.map(
            Cache.get(responses, key),
            Option.match({
              onNone: () => prepareRecovery(notFound(key)),
              onSome: (respond) => respond,
            })
          );
          return respond(
            recoverUnavailable(response, () => unavailable(key)),
            request
          );
        }
      );

    return { serveFixed, serveCached, serveKeyed } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Digest.layerWebCrypto));
}
