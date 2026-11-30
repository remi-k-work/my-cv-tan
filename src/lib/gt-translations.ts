// services, features, and other libraries
import { Effect, Option, Schema } from "effect";
import { gtFallback } from "gt-i18n";
import { getGTInternal } from "gt-i18n/internal";
import { preferredLanguageFromLocale } from "@/domain/language";

// types
import type { Cause } from "effect";
import type { PreferredLanguage } from "@/domain/language";
import type { Translate, Translation } from "@/domain/models";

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

// One resolved Translate per language. The committed dictionaries are static, so a resolved
// function is safe to reuse for the life of the process: `head()` and the JSON-LD builders read it
// synchronously through `translateFor`, which cannot yield an Effect
const TRANSLATE_CACHE = new Map<PreferredLanguage, Translate>();

// Resolves and caches the plain source-string translate for a language; the root loader primes
// this inside a request before any synchronous `head()` runs; `gt-i18n` has no
// `translateForLanguage` helper; `getGTInternal` is the condition-store-agnostic resolver (see the
// Step B0 spike in gt-translations.test.ts)
export const resolveTranslate = (preferredLanguage: PreferredLanguage): Effect.Effect<Translate, Cause.UnknownError> =>
  Option.match(Option.fromNullishOr(TRANSLATE_CACHE.get(preferredLanguage)), {
    onSome: Effect.succeed,
    onNone: () =>
      Effect.tryPromise(() => getGTInternal({ locale: preferredLanguage, enableI18n: true })).pipe(
        Effect.tap((translate) => Effect.sync(() => TRANSLATE_CACHE.set(preferredLanguage, translate)))
      ),
  });

// The identity translator the English-only surfaces render with, and the fallback when the root
// loader has not primed a locale; a source with `{placeholders}` still interpolates, so an unprimed
// request shows the English sentence with its data filled in rather than the raw template
export const translateSource: Translate = (source, variables) => (variables ? gtFallback(source, variables) : source);

// The synchronous read at the request boundary; an unprimed language reads as identity — the
// English source — matching `headLanguage`'s fallback when the root loader has not resolved a locale
export const translateFor = (preferredLanguage: PreferredLanguage): Translate => TRANSLATE_CACHE.get(preferredLanguage) ?? translateSource;

// Pairs the language with its translator once, so a head threads one dependency through every
// builder instead of each builder resolving the cache again
export const translationFor = (preferredLanguage: PreferredLanguage): Translation => ({ preferredLanguage, translate: translateFor(preferredLanguage) });

// Primes the cache from the root loader on the server and from the client entry before hydration;
// the committed dictionaries are immutable, so one resolved translate serves the whole process
export const primeLocalizedCopy = (preferredLanguage: PreferredLanguage): Promise<Translate> =>
  Effect.runPromise(resolveTranslate(preferredLanguage));
