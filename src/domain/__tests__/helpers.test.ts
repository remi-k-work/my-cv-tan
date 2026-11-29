// The pure, cross-feature helpers in src/domain/helpers.ts: language normalization and the identity
// translator, which every surface resolves the site language through

import { assert, describe, it } from "@effect/vitest";
import { preferredLanguageFromLocale, translateSource } from "../helpers";

describe("preferredLanguageFromLocale", () => {
  it("keeps Polish only for the exact configured locale and resolves everything else to English", () => {
    assert.strictEqual(preferredLanguageFromLocale("pl"), "pl");
    // Region-suffixed, upper-cased and unknown spellings are not the configured locale
    assert.strictEqual(preferredLanguageFromLocale("pl-PL"), "en");
    assert.strictEqual(preferredLanguageFromLocale("PL"), "en");
    assert.strictEqual(preferredLanguageFromLocale("en"), "en");
    assert.strictEqual(preferredLanguageFromLocale("en-US"), "en");
    assert.strictEqual(preferredLanguageFromLocale(""), "en");
    assert.strictEqual(preferredLanguageFromLocale("de"), "en");
    assert.strictEqual(preferredLanguageFromLocale("polski"), "en");
  });

  it("stays total for any locale string a caller can hand it", () => {
    for (const locale of ["pl", "en", "pl-PL", "en-GB", "", "xx", "0", "pl-pl", "pl "]) {
      assert.include(["en", "pl"], preferredLanguageFromLocale(locale));
    }
  });
});

it("translateSource is the identity function the source-language surfaces render with", () => {
  assert.strictEqual(translateSource("Experience"), "Experience");
  assert.strictEqual(translateSource(""), "");
  // The English-only documents must publish the source string unchanged, so a translated-looking
  // value here would mean a dictionary leaked into a surface that declares English
  assert.strictEqual(translateSource("Rzeszów, Poland"), "Rzeszów, Poland");
  assert.strictEqual(translateSource("Already translated"), translateSource("Already translated"));
});

it("translateSource interpolates a source that carries placeholders", () => {
  // The fallback must fill in authored data rather than publish a raw `{role}` template when the
  // root loader has not primed a locale yet
  assert.strictEqual(translateSource("Screenshot of {title}", { title: "Full-Stack Developer" }), "Screenshot of Full-Stack Developer");
  assert.strictEqual(translateSource("{role} at {company}", { role: "Developer", company: "Acme" }), "Developer at Acme");
});
