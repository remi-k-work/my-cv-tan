// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { resolveTranslate, translateFor } from "@/lib/gt-translations";

// types
import type { Cause } from "effect";
import type { PreferredLanguage, Translate } from "@/domain/models";

// The one translation service the HTML head and JSON-LD builders use; `resolve` primes the
// process-local per-language cache inside a request; `translate` reads it synchronously from
// `head()`, which cannot yield an Effect; unprimed languages read as identity (the English source)
export class LocalizedCopy extends Context.Service<
  LocalizedCopy,
  {
    readonly resolve: (preferredLanguage: PreferredLanguage) => Effect.Effect<Translate, Cause.UnknownError>;
    readonly translate: (preferredLanguage: PreferredLanguage) => Translate;
  }
>()("my-cv-v4-tan/services/LocalizedCopy") {
  static readonly layer = Layer.succeed(LocalizedCopy, LocalizedCopy.of({ resolve: resolveTranslate, translate: translateFor }));
}

// Primes the cache from the root loader, which runs in both the server and the client bundle
// The layer holds no dependencies or resources, so a one-shot program is enough here: routing it
// through a managed runtime would only add a server/client split for the same single call
export const primeLocalizedCopy = (preferredLanguage: PreferredLanguage) =>
  Effect.runPromise(Effect.flatMap(LocalizedCopy, (localized) => localized.resolve(preferredLanguage)).pipe(Effect.provide(LocalizedCopy.layer)));
