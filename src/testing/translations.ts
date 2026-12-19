// services, features, and other libraries
import { Effect } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Localizer, Translate } from "@/domain/models";

// constants
import { SITE_LANGUAGES } from "@/domain/language";

const cachedLocalizers = new Map<SiteLanguage, Localizer>();

export const initializeTranslations = (): Promise<void> =>
  Effect.runPromise(
    Effect.forEach(SITE_LANGUAGES, (language) =>
      resolveLocalizer(language).pipe(Effect.tap((localizer) => Effect.sync(() => cachedLocalizers.set(language, localizer))))
    )
  ).then(() => undefined);

export const testLocalizer = (language: SiteLanguage): Localizer => {
  const localizer = cachedLocalizers.get(language);
  if (localizer === undefined) throw new Error(`initializeTranslations() must be awaited before testLocalizer("${language}")`);
  return localizer;
};

export const testTranslate = (language: SiteLanguage): Translate => testLocalizer(language).translate;
