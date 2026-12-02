// services, features, and other libraries
import { Cache, Context, Effect, Layer } from "effect";
import { getGTInternal } from "gt-i18n/internal";
import { sourceTranslate } from "@/lib/gt-translations";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Localizer } from "@/domain/models";

// constants
import { SITE_LANGUAGES } from "@/domain/language";

// Encapsulates GT dictionary resolution and per-language translator caching inside an Effect
// service so heads and builders never read module-global mutable state
export class Translations extends Context.Service<Translations>()("my-cv-v4-tan/services/Translations", {
  make: Effect.gen(function* () {
    const cache = yield* Cache.make({
      capacity: SITE_LANGUAGES.length,
      lookup: (language: SiteLanguage) =>
        Effect.tryPromise(() => getGTInternal({ locale: language, enableI18n: true })).pipe(
          Effect.catch((error) =>
            Effect.logWarning(`Failed to resolve translations for "${language}"; falling back to source`, error).pipe(Effect.as(sourceTranslate))
          )
        ),
    });

    const translateFor = (language: SiteLanguage) => Cache.get(cache, language);
    const localizerFor = Effect.fnUntraced(function* (language: SiteLanguage): Effect.fn.Return<Localizer> {
      const translate = yield* translateFor(language);
      return { language, translate };
    });

    return { translateFor, localizerFor } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
