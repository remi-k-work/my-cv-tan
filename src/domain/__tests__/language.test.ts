// The language vocabulary in src/domain/language.ts: the normalizer every surface resolves the site
// language through

import { assert, describe, it } from "@effect/vitest";
import { preferredLanguageFromLocale } from "../language";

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
