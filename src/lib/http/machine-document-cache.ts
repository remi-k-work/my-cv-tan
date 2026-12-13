// services, features, and other libraries
import { Context, Duration, Effect, Exit, Layer } from "effect";
import { Digest } from "effect/crypto";

const TEXT_ENCODER = new TextEncoder();

// A request-invariant body is encoded, measured and hashed once, then reused without repeating that work per response
export interface EncodedMachineDocument {
  readonly body: Uint8Array<ArrayBuffer>;
  readonly contentLength: number;
  readonly etag: string;
}

// Owns the runtime-long document lifecycle: successful bodies and hashes are reused, failures are retried
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;

    const cache = <A, E, R>(body: Effect.Effect<A, E, R>): Effect.Effect<Effect.Effect<A, E, R>> =>
      Effect.cachedWithTTL(body, (exit) => (Exit.isSuccess(exit) ? Duration.infinity : Duration.zero));

    const encodeText = (text: string): Effect.Effect<EncodedMachineDocument> => {
      const body = TEXT_ENCODER.encode(text);
      return Effect.map(digest.digestHex(Digest.sha256, body), (hash) => ({ body, contentLength: body.byteLength, etag: `"${hash}"` }));
    };

    const cacheText = <E, R>(body: Effect.Effect<string, E, R>): Effect.Effect<Effect.Effect<EncodedMachineDocument, E, R>> =>
      cache(body.pipe(Effect.flatMap(encodeText)));

    return { cache, cacheText, encodeText } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Digest.layerWebCrypto));
}
