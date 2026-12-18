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
const decodeTranslationDictionary = Schema.decodeUnknownEffect(TranslationDictionary);
const resolutionError = (cause: unknown) => (cause instanceof LocalizerResolutionError ? cause : new LocalizerResolutionError({ cause }));

// The committed dictionaries are the single source of copy; GT owns hashing and lookup, so this
// module never re-implements them. Import and validation failures share the localizer error type.
export const loadTranslationsEffect = Effect.fnUntraced(function* (locale: string) {
  const dictionary = yield* Effect.tryPromise({
    try: () => TRANSLATION_LOADERS[preferredLanguageFromLocale(locale)](),
    catch: resolutionError,
  });
  return yield* decodeTranslationDictionary(dictionary.default).pipe(Effect.mapError(resolutionError));
});

// GT's translation cache crosses the Promise boundary only here
export const loadTranslations = (locale: string) => Effect.runPromise(loadTranslationsEffect(locale));

// Resolves one negotiated translator without reading GT's ambient request state
export const resolveLocalizer = (language: SiteLanguage): Effect.Effect<Localizer, LocalizerResolutionError> =>
  Effect.tryPromise({
    try: () => getGTInternal({ locale: language, enableI18n: true }),
    catch: resolutionError,
  }).pipe(Effect.map((translate) => ({ language, translate })));
