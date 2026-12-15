// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Digest } from "effect/crypto";
import { cacheSuccessful } from "@/lib/cache";
import { machineDocumentResponse } from "./machine-documents";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentIdentity, MachineDocumentResponder, UnavailableDocument } from "./machine-documents";

export type MachineDocumentHandler<R = never> = (request: Request) => Effect.Effect<Response, never, R>;
type DataBackedIdentity = MachineDocumentIdentity & { readonly kind: UnavailableDocument["kind"] };

// constants
const TEXT_ENCODER = new TextEncoder();
const FALLBACK_CAPACITY = 100;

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
      if (fallbackResponses.size === FALLBACK_CAPACITY) {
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
      fallback: UnavailableDocument,
      request: Request
    ): Effect.Effect<Response, never, R> =>
      response.pipe(
        Effect.map((respond) => respond(request)),
        Effect.catchTag("RequiredDataError", (error) =>
          Effect.logError(`[${fallback.contentLocation}]: ${error.message}`).pipe(Effect.as(prepareFallback(fallback)(request)))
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
          return (request) => serve(response, fallback, request);
        }
      );

    return { prepareResponse, serve, serveFixed, serveCached } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Digest.layerWebCrypto));
}
