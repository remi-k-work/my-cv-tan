import { assert, it } from "@effect/vitest";
import { preferredLanguageFromLocale, SITE_LANGUAGES } from "@/domain/language";
import gtConfig from "../../../gt.config.json";

it("preferredLanguageFromLocale accepts regional tags and falls back for unsupported locales", () => {
  assert.strictEqual(preferredLanguageFromLocale("pl-PL"), "pl");
  assert.strictEqual(preferredLanguageFromLocale(" EN-us "), "en");
  assert.strictEqual(preferredLanguageFromLocale("de-DE"), "en");
  assert.strictEqual(preferredLanguageFromLocale(""), "en");
});

it("GT config and SiteLanguage declare the same locale set", () => {
  const configuredLanguages = [gtConfig.defaultLocale, ...gtConfig.locales].sort();

  assert.deepStrictEqual(configuredLanguages, [...SITE_LANGUAGES].sort());
});
