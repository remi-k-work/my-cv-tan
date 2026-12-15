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

// Owns successful body caching, response preparation and required-data recovery for the runtime lifetime
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;

    const prepareResponse = (text: string, identity: MachineDocumentIdentity): Effect.Effect<MachineDocumentResponder> => {
      const body = TEXT_ENCODER.encode(text);
      return Effect.map(digest.digestHex(Digest.sha256, body), (hash) => machineDocumentResponse({ ...identity, body, etag: `"${hash}"`, outcome: "ok" }));
    };

    const serve = <R>(response: Effect.Effect<MachineDocumentResponder, RequiredDataError, R>, fallback: UnavailableDocument): MachineDocumentHandler<R> => {
      let unavailable: MachineDocumentResponder | undefined;

      return (request) =>
        response.pipe(
          Effect.map((respond) => respond(request)),
          Effect.catchTag("RequiredDataError", (error) => {
            const respond = (unavailable ??= machineDocumentResponse(fallback));
            return Effect.logError(`[${fallback.contentLocation}]: ${error.message}`).pipe(Effect.as(respond(request)));
          })
        );
    };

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
        (response) =>
          serve(response, {
            kind: identity.kind,
            outcome: "unavailable",
            body: unavailableBody,
            contentLocation: identity.contentLocation,
          })
      );

    return { prepareResponse, serve, serveFixed, serveCached } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Digest.layerWebCrypto));
}
