// services, features, and other libraries
import { Effect, Schema } from "effect";
import { getGTInternal } from "gt-i18n/internal";
import { preferredLanguageFromLocale } from "@/domain/language";
import { LocalizerResolutionError } from "@/domain/errors";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Localizer } from "@/domain/models";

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

// Resolves one negotiated translator without reading GT's ambient request state
export const resolveLocalizer = (language: SiteLanguage): Effect.Effect<Localizer, LocalizerResolutionError> =>
  Effect.tryPromise({
    try: () => getGTInternal({ locale: language, enableI18n: true }),
    catch: (cause) => new LocalizerResolutionError({ cause }),
  }).pipe(Effect.map((translate) => ({ language, translate })));
