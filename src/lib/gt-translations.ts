// services, features, and other libraries
import { Effect, Schema } from "effect";
import { createMessages } from "gt-i18n/internal";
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

const TranslationDictionaryValue = Schema.Union([Schema.String, Schema.Array(Schema.Unknown)]);
const TranslationDictionary = Schema.Record(Schema.String, TranslationDictionaryValue);
const decodeTranslationDictionary = Schema.decodeUnknownEffect(TranslationDictionary);
// The import failure and the decode ParseError are both raw causes: nothing upstream ever raises
// the localizer error itself, so wrapping never has to unwrap a previous LocalizerResolutionError
const resolutionError = (cause: unknown) => new LocalizerResolutionError({ cause });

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

// The GT plugin's generated config probes `default` before `loadTranslations`; export the same
// function both ways so the probe resolves and the bundler emits no undefined-import warning
export default loadTranslations;

// Builds an explicit renderer from one dictionary: GT hashes each message tree and asks this
// lookup by hash, so resolution never reads the ambient GT request state or global cache
const createLocalizer = (language: SiteLanguage, dictionary: typeof TranslationDictionary.Type): Localizer => ({
  language,
  translate: createMessages({
    getLocale: () => language,
    lookupTranslation: (_tree, options) => dictionary[options.$_hash],
  }),
});

// Resolves one negotiated translator from the committed dictionary for its language
export const resolveLocalizer = (language: SiteLanguage): Effect.Effect<Localizer, LocalizerResolutionError> =>
  Effect.map(loadTranslationsEffect(language), (dictionary) => createLocalizer(language, dictionary));
