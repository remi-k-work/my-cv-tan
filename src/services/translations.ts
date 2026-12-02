// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { getGTInternal } from "gt-i18n/internal";
import { sourceTranslate } from "@/lib/gt-translations";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Localizer, Translate } from "@/domain/models";

// Encapsulates GT dictionary resolution and per-language translator memoization inside an Effect
// service so heads and builders never read module-global mutable state
export class Translations extends Context.Service<Translations>()("my-cv-v4-tan/services/Translations", {
  make: Effect.sync(() => {
    const cache = new Map<SiteLanguage, Translate>();

    const translateFor = Effect.fnUntraced(function* (language: SiteLanguage) {
      const cached = cache.get(language);
      if (cached !== undefined) return cached;

      const translate = yield* Effect.tryPromise(() => getGTInternal({ locale: language, enableI18n: true })).pipe(
        Effect.catch((error) =>
          Effect.logWarning(`Failed to resolve translations for "${language}"; falling back to source`, error).pipe(Effect.as(sourceTranslate))
        )
      );
      cache.set(language, translate);
      return translate;
    });

    const localizerFor = (language: SiteLanguage): Effect.Effect<Localizer> => Effect.map(translateFor(language), (translate) => ({ language, translate }));

    return { translateFor, localizerFor } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
