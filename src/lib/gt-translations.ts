// services, features, and other libraries
import { Effect, Schema } from "effect";
import { gtFallback } from "gt-i18n";
import { getGTInternal } from "gt-i18n/internal";
import { preferredLanguageFromLocale } from "@/domain/language";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Localizer, Translate } from "@/domain/models";

// constants
import { SOURCE_LANGUAGE } from "@/domain/language";

// An explicit map of allowed dictionaries: each import stays statically analyzable, so the
// bundler knows exactly which locale files exist instead of widening the glob to the folder
const TRANSLATION_LOADERS = {
  en: () => import("../_gt/en.json"),
  pl: () => import("../_gt/pl.json"),
} as const;

const TranslationDictionary = Schema.Record(Schema.String, Schema.String);
const decodeTranslationDictionary = Schema.decodeUnknownSync(TranslationDictionary);

// The loader GT's translation cache reads a locale through. The committed dictionaries are the
// single source of copy; GT owns hashing and lookup, so this module never re-implements them
export async function loadTranslations(locale: string) {
  return decodeTranslationDictionary((await TRANSLATION_LOADERS[preferredLanguageFromLocale(locale)]()).default);
}

// The identity translator the English-only surfaces render with, and the fallback when a dictionary
// lookup fails; a source with `{placeholders}` still interpolates cleanly
export const sourceTranslate: Translate = (source, variables) => (variables ? gtFallback(source, variables) : source);

// Resolves one negotiated translator without reading GT's ambient request state
export const resolveLocalizer = (language: SiteLanguage): Effect.Effect<Localizer> =>
  Effect.tryPromise(() => getGTInternal({ locale: language, enableI18n: true })).pipe(
    Effect.catch((error) =>
      Effect.logWarning(`Failed to resolve translations for "${language}"; falling back to source`, error).pipe(Effect.as(sourceTranslate))
    ),
    Effect.map((translate) => ({ language, translate }))
  );

// The English source as one Localizer: every Machine document resolves its source
// projections through this value, so no surface needs a source-prefixed function family
export const SOURCE_LOCALIZER: Localizer = { language: SOURCE_LANGUAGE, translate: sourceTranslate };
