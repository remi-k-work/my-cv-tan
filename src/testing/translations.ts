// services, features, and other libraries
import { Effect } from "effect";
import { initializeGT } from "gt-tanstack-start";
import gtConfig from "../../gt.config.json";
import { loadTranslations } from "@/lib/gt-translations";
import { Translations } from "@/services/translations";
import { RuntimeServer } from "@/lib/runtime-server";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Localizer, Translate } from "@/domain/models";

// constants
import { SITE_LANGUAGES } from "@/domain/language";

initializeGT({ ...gtConfig, loadTranslations, _reload: () => {} });

const cachedLocalizers = new Map<SiteLanguage, Localizer>();

export const initializeTranslations = (): Promise<void> =>
  RuntimeServer.runPromise(
    Effect.forEach(SITE_LANGUAGES, (language) =>
      Translations.use((translations) => translations.localizerFor(language)).pipe(
        Effect.tap((localizer) => Effect.sync(() => cachedLocalizers.set(language, localizer)))
      )
    )
  ).then(() => undefined);

export const testLocalizer = (language: SiteLanguage): Localizer => {
  const localizer = cachedLocalizers.get(language);
  if (localizer === undefined) throw new Error(`initializeTranslations() must be awaited before testLocalizer("${language}")`);
  return localizer;
};

export const testTranslate = (language: SiteLanguage): Translate => testLocalizer(language).translate;
