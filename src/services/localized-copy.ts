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
