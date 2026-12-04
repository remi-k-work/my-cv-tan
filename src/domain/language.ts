// services, features, and other libraries
import { Option, Schema } from "effect";

// types
export type SiteLanguage = typeof SiteLanguage.Type;

// constants
export const SITE_LANGUAGES = ["en", "pl"] as const;
export const SOURCE_LANGUAGE = "en" as const satisfies SiteLanguage;
export const FALLBACK_LANGUAGE = "en" as const satisfies SiteLanguage;
export const SITE_LANGUAGE_NAMES = { en: "English", pl: "Polish" } as const satisfies Readonly<Record<SiteLanguage, string>>;

export const SiteLanguage = Schema.Literals(SITE_LANGUAGES);
const decodePreferredLanguage = Schema.decodeUnknownOption(SiteLanguage);

// Normalizes any locale string a caller can hand us onto the site's supported languages
export const preferredLanguageFromLocale = (locale: string): SiteLanguage => Option.getOrUndefined(decodePreferredLanguage(locale)) ?? FALLBACK_LANGUAGE;
