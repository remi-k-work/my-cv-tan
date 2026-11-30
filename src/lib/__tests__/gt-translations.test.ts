// The translation boundary every localized HTML document reads its copy through: the committed
// locale dictionaries GT's cache loads each locale with.

import { assert, describe, it } from "@effect/vitest";
import { Option, Predicate, Record, Schema } from "effect";
import { initializeGT } from "gt-tanstack-start";
import { getGTInternal } from "gt-i18n/internal";
import gtConfig from "../../../gt.config.json";
import { loadTranslations, sourceTranslate } from "@/lib/gt-translations";
import { preferredLanguageFromLocale, DEFAULT_LANGUAGE } from "@/domain/language";
import { KNOWS_ABOUT, SITE_NAME, SOCIAL_PROFILES } from "@/domain/site";

// Initializes the GT runtime the way the router does, so the translate function reads the same
// cached dictionary a route does.
initializeGT({ ...gtConfig, loadTranslations, _reload: () => {} });

// The same shape the loader asserts, read through the module's own decoder: a dictionary is a
// record of hash-keyed strings, and the decoder rejects anything else
const TranslationDictionary = Schema.Record(Schema.String, Schema.String);
const isTranslationDictionary = Schema.is(TranslationDictionary);

describe("loadTranslations", () => {
  it("resolves the requested language's committed dictionary", async () => {
    assert.isTrue(isTranslationDictionary(await loadTranslations("en")));
    assert.isTrue(isTranslationDictionary(await loadTranslations("pl")));
  });

  it("normalizes a locale the site does not declare onto the default language", async () => {
    // A region suffix, casing or an unknown spelling is not a configured locale, so the map of
    // allowed dictionaries hands the caller the same default bundle the schema resolves to
    assert.deepStrictEqual(await loadTranslations("pl-PL"), await loadTranslations(DEFAULT_LANGUAGE));
    assert.deepStrictEqual(await loadTranslations("de"), await loadTranslations(DEFAULT_LANGUAGE));
  });

  it("keeps every entry a string, so a dictionary lookup never reads a non-string value", async () => {
    for (const locale of ["en", "pl"]) {
      const dictionary = await loadTranslations(locale);
      assert.isTrue(Record.every(dictionary, Predicate.isString));
    }
  });
});

describe("committed dictionaries", () => {
  // A term both languages spell the same is not a missing translation. The site declares which
  // vocabulary is deliberately identical — the brand, the topic labels and the profile names — and
  // everything else must be real Polish.
  const IDENTICAL_BY_DESIGN = new Set<string>(["Captcha", "Email", SITE_NAME, ...KNOWS_ABOUT, ...SOCIAL_PROFILES.map(({ name }) => name)]);

  it("carries the same keys in every locale", async () => {
    const en = await loadTranslations("en");
    const pl = await loadTranslations("pl");

    assert.deepStrictEqual(Object.keys(pl).sort(), Object.keys(en).sort());
  });

  it("keeps no Polish entry a silent copy of its English source", async () => {
    const en = await loadTranslations("en");
    const pl = await loadTranslations("pl");
    // A gt generate run fills any source it could not translate with the English string, so a
    // value that still equals its source is the machine-readable signal of missing Polish copy
    const untranslated = Object.keys(en).filter((key) => pl[key] === en[key] && !IDENTICAL_BY_DESIGN.has(en[key] ?? ""));

    assert.deepStrictEqual(
      untranslated.map((key) => `${key} = ${en[key]}`),
      []
    );
  });
});

it("the locale vocabulary every dictionary is selected through is limited to the site's languages", () => {
  // `preferredLanguageFromLocale` is the single decoder the loaders are keyed on, so an unlisted
  // spelling must land on the default rather than widen the dictionary map
  assert.deepStrictEqual(Option.some(preferredLanguageFromLocale("pl")), Option.some("pl"));
  for (const locale of ["en", "pl-PL", "de", "", "polski"]) {
    assert.include(["en", "pl"], preferredLanguageFromLocale(locale));
  }
});

// Step B0 feasibility spike: `head()` and the JSON-LD builders are synchronous, but the committed
// dictionaries load asynchronously. These tests prove the sync path server-side — that a plain
// source string can be resolved to a known translation for a chosen language, cached, and read back
// synchronously — before any builder is wired to it.
describe("per-locale synchronous translate (Step B0 spike)", () => {
  // gt exposes three resolution shapes over one committed dictionary:
  //   - `t(source)` / `gt(source)`: translate a plain source string (the site's `Translate` shape)
  //   - `m(msg(source))`: resolve a message registered with `msg(...)`, decoding its options first
  //   - `t(id)` via `getTranslations`: a dictionary lookup by an explicit id
  // The builders need the plain-string shape, so this spike resolves it per locale through
  // `getGTInternal`, the condition-store-agnostic resolver. `gt-i18n` exports no `translateForLanguage`
  // helper; this is that primitive (B1 wraps it as the cached `translateFor`).
  const translateForLanguage = (locale: string) => getGTInternal({ locale, enableI18n: true });

  it("resolves a known registered source to its committed translation", async () => {
    const en = await translateForLanguage("en");
    const pl = await translateForLanguage("pl");

    // English is the source of truth, so its dictionary maps every entry back to itself
    assert.strictEqual(en("Home"), "Home");
    // A committed Polish entry: "Home" is "Dom" (see src/_gt/pl.json)
    assert.strictEqual(pl("Home"), "Dom");
    assert.strictEqual(pl("Contact"), "Kontakt");
  });

  it("falls back to the source string for an unregistered message", async () => {
    const pl = await translateForLanguage("pl");

    // No dictionary entry means no translation, so the source passes through unchanged
    assert.strictEqual(pl("__not_a_registered_source__"), "__not_a_registered_source__");
  });

  it("reads back a cached translate and stays identity for an unprimed language", async () => {
    // The shape B1 will hold: one resolved Translate per language, read synchronously
    const cache = new Map<string, (source: string) => string>();
    const identity = (source: string) => source;

    const resolved = await translateForLanguage("pl");
    cache.set("pl", resolved);

    // The cached value is the very function that was resolved, not a re-derived copy
    assert.strictEqual(cache.get("pl"), resolved);
    assert.strictEqual((cache.get("pl") ?? identity)("Home"), "Dom");
    // An unprimed language reads as identity — i.e. the English source — the same safe fallback
    // `headLanguage` already applies when the root loader has not resolved a locale
    assert.strictEqual((cache.get("de") ?? identity)("Home"), "Home");
  });
});

describe("sourceTranslate", () => {
  it("is the identity function the source-language surfaces render with", () => {
    assert.strictEqual(sourceTranslate("Experience"), "Experience");
    assert.strictEqual(sourceTranslate(""), "");
    // The English-only documents must publish the source string unchanged, so a translated-looking
    // value here would mean a dictionary leaked into a surface that declares English
    assert.strictEqual(sourceTranslate("Rzeszów, Poland"), "Rzeszów, Poland");
    assert.strictEqual(sourceTranslate("Already translated"), sourceTranslate("Already translated"));
  });

  it("interpolates a source that carries placeholders", () => {
    // The fallback must fill in authored data rather than publish a raw `{role}` template when the
    // root loader has not primed a locale yet
    assert.strictEqual(sourceTranslate("Screenshot of {title}", { title: "Full-Stack Developer" }), "Screenshot of Full-Stack Developer");
    assert.strictEqual(sourceTranslate("{role} at {company}", { role: "Developer", company: "Acme" }), "Developer at Acme");
  });
});
