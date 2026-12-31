// services, features, and other libraries
import { Array, flow, Option, Record, Schema, String } from "effect";

// types
export type SiteLanguage = typeof SiteLanguage.Type;

// constants
export const SITE_LANGUAGES = ["en", "pl"] as const;
export const SOURCE_LANGUAGE = "en" as const satisfies SiteLanguage;
export const FALLBACK_LANGUAGE = "en" as const satisfies SiteLanguage;
export const SITE_LANGUAGE_NAMES = { en: "English", pl: "Polish" } as const satisfies Record.ReadonlyRecord<SiteLanguage, string>;

export const SiteLanguage = Schema.Literals(SITE_LANGUAGES);
const decodePreferredLanguage = Schema.decodeUnknownOption(SiteLanguage);

// Accepts both supported language tags and their regional variants, such as pl-PL
export const preferredLanguageFromLocale = flow(
  String.trim,
  String.toLowerCase,
  String.split("-"),
  Array.head,
  Option.flatMap(decodePreferredLanguage),
  Option.getOrElse(() => FALLBACK_LANGUAGE)
);
