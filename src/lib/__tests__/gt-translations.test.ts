import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { Translations } from "@/services/translations";
import { preferredLanguageFromLocale, SITE_LANGUAGES } from "@/domain/language";
import gtConfig from "../../../gt.config.json";
import "@/testing/translations";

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

it.effect("Translations resolves and memoizes a Localizer per language", () =>
  Effect.gen(function* () {
    const translations = yield* Translations;
    const first = yield* translations.localizerFor("pl");
    const second = yield* translations.localizerFor("pl");
    const english = yield* translations.localizerFor("en");

    assert.strictEqual(first.language, "pl");
    assert.strictEqual(first.translate, second.translate);
    assert.strictEqual(first.translate("Not Found"), "Nie znaleziono");
    assert.strictEqual(english.translate("Not Found"), "Not Found");
  }).pipe(Effect.provide(Translations.layer))
);
