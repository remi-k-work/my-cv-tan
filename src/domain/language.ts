// The language vocabulary: the languages the site serves, the schema and constants that name them,
// and the normalizer that maps any incoming locale onto a served language. Every surface resolves
// the site language through this one module.

// services, features, and other libraries
import { Option, Schema, pipe } from "effect";

export const SITE_LANGUAGES = ["en", "pl"] as const;

export const PreferredLanguage = Schema.Literals(SITE_LANGUAGES);
export type PreferredLanguage = typeof PreferredLanguage.Type;

export const DEFAULT_LANGUAGE = "en" as const satisfies PreferredLanguage;
export const SITE_LANGUAGE_NAMES = { en: "English", pl: "Polish" } as const satisfies Readonly<Record<PreferredLanguage, string>>;

const decodePreferredLanguage = Schema.decodeUnknownOption(PreferredLanguage);

// Normalizes any locale string a caller can hand us onto the site's supported languages
export const preferredLanguageFromLocale = (locale: string): PreferredLanguage =>
  pipe(decodePreferredLanguage(locale), Option.getOrElse(() => DEFAULT_LANGUAGE));
