// services, features, and other libraries
import { Cache, Context, Duration, Effect, Equal, Exit, Hash, Layer, Option, pipe } from "effect";
import { Digest } from "effect/crypto";
import { cacheSuccessful } from "@/lib/cache";
import { machineDocumentResponse } from "./machine-documents";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentIdentity, MachineDocumentResponder, NotFoundDocument, UnavailableDocument } from "./machine-documents";

type DataBackedIdentity = MachineDocumentIdentity & { readonly kind: UnavailableDocument["kind"] };
type RecoveryDocument = UnavailableDocument | NotFoundDocument;

const recoveryCacheKey = (document: RecoveryDocument) =>
  `${document.kind}:${document.outcome}:${pipe(
    Option.fromNullishOr(document.contentLocation),
    Option.getOrElse(() => "")
  )}`;

// Equality excludes the body so cache hits do not re-read or re-encode fallback content
class RecoveryCacheKey implements Equal.Equal {
  readonly key: string;

  constructor(readonly document: RecoveryDocument) {
    this.key = recoveryCacheKey(document);
  }

  [Equal.symbol](that: Equal.Equal): boolean {
    return that instanceof RecoveryCacheKey && this.key === that.key;
  }

  [Hash.symbol](): number {
    return Hash.string(this.key);
  }
}

// constants
import { TEXT_ENCODER } from "./machine-documents";

const RESPONSE_CAPACITY = 100;

// Owns successful body caching, response preparation and required-data recovery for the runtime lifetime
export class MachineDocumentCache extends Context.Service<MachineDocumentCache>()("my-cv-v4-tan/lib/http/MachineDocumentCache", {
  make: Effect.gen(function* () {
    const digest = yield* Digest.Digest;
    // Bound arbitrary dynamic URLs during recovery; document kinds and outcomes at one location need distinct envelopes
    const recoveryResponses = yield* Cache.makeWith((key: RecoveryCacheKey) => Effect.sync(() => machineDocumentResponse(key.document)), {
      capacity: RESPONSE_CAPACITY,
    });
    const prepareRecovery = (document: RecoveryDocument) => Cache.get(recoveryResponses, new RecoveryCacheKey(document));

    const prepareResponse = Effect.fnUntraced(function* (text: string, identity: MachineDocumentIdentity) {
      const body = TEXT_ENCODER.encode(text);
      const hash = yield* digest.digestHex(Digest.sha256, body);
      return machineDocumentResponse({ ...identity, body, etag: `"${hash}"`, outcome: "ok" });
    });

    const recoverUnavailable = <R>(
      response: Effect.Effect<MachineDocumentResponder, RequiredDataError, R>,
      fallback: () => UnavailableDocument
    ): Effect.Effect<MachineDocumentResponder, never, R> =>
      response.pipe(
        Effect.catchTag("RequiredDataError", (error) => {
          const unavailable = fallback();
          return Effect.andThen(Effect.logError(`[${unavailable.contentLocation}]: ${error.message}`), prepareRecovery(unavailable));
        })
      );

    const serveFixed = Effect.fnUntraced(function* (text: string, identity: MachineDocumentIdentity) {
      const responder = yield* prepareResponse(text, identity);
      return (request: Request) => Effect.sync(() => responder(request));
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
      const fallback: UnavailableDocument = {
        kind: identity.kind,
        outcome: "unavailable",
        body: unavailableBody,
        contentLocation: identity.contentLocation,
      };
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
          if (Option.isNone(value)) return Option.none<MachineDocumentResponder>();

          const { text, identity } = render(value.value);
          return Option.some(yield* prepareResponse(text, identity));
        }),
        {
          capacity: RESPONSE_CAPACITY,
          timeToLive: (exit) => (Exit.isSuccess(exit) && Option.isSome(exit.value) ? Duration.infinity : Duration.zero),
          requireServicesAt: "lookup",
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
