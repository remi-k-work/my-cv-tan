// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Digest } from "effect/crypto";
import { cacheSuccessful } from "@/lib/cache";
import { machineDocumentResponse } from "./machine-documents";

// types
import type { MachineDocumentResponder, ServedMachineDocument } from "./machine-documents";

const TEXT_ENCODER = new TextEncoder();

// A request-invariant body is encoded, measured and hashed once, then reused without repeating that work per response
export interface EncodedMachineDocument {
  readonly body: Uint8Array<ArrayBuffer>;
  readonly contentLength: number;
  readonly etag: string;
}

// Owns the runtime-long document lifecycle: successful bodies, hashes and response headers are reused, failures are retried
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;

    const encodeText = (text: string): Effect.Effect<EncodedMachineDocument> => {
      const body = TEXT_ENCODER.encode(text);
      return Effect.map(digest.digestHex(Digest.sha256, body), (hash) => ({ body, contentLength: body.byteLength, etag: `"${hash}"` }));
    };

    // Cache the complete read-render-encode-respond lifecycle so request-invariant headers are also built only once
    const cacheResponse = <A, E, R>(
      source: Effect.Effect<A, E, R>,
      render: (value: A) => string,
      describe: (document: EncodedMachineDocument) => ServedMachineDocument
    ): Effect.Effect<Effect.Effect<MachineDocumentResponder, E, R>> =>
      cacheSuccessful(
        source.pipe(
          Effect.map(render),
          Effect.flatMap(encodeText),
          Effect.map((document) => machineDocumentResponse(describe(document)))
        )
      );

    return { cacheResponse, encodeText } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Digest.layerWebCrypto));
}
