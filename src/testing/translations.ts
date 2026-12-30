// services, features, and other libraries
import { Effect, MutableHashMap, Option } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Localizer, Translate } from "@/domain/models";

// constants
import { SITE_LANGUAGES } from "@/domain/language";

const cachedLocalizers = MutableHashMap.empty<SiteLanguage, Localizer>();

export const initializeTranslations = (): Promise<void> =>
  Effect.runPromise(
    Effect.forEach(
      SITE_LANGUAGES,
      (language) => resolveLocalizer(language).pipe(Effect.tap((localizer) => Effect.sync(() => MutableHashMap.set(cachedLocalizers, language, localizer)))),
      // Only the cache publication matters, so the resolved localizers are never collected
      { discard: true }
    )
  );

export const testLocalizer = (language: SiteLanguage): Localizer =>
  Option.getOrThrowWith(
    MutableHashMap.get(cachedLocalizers, language),
    () => new Error(`initializeTranslations() must be awaited before testLocalizer("${language}")`)
  );

export const testTranslate = (language: SiteLanguage): Translate => testLocalizer(language).translate;
