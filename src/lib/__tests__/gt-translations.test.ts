import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { msg } from "gt-i18n";
import { SITE_LANGUAGES } from "@/domain/language";
import { loadTranslations, loadTranslationsEffect, resolveLocalizer } from "@/lib/gt-translations";
import gtConfig from "../../../gt.config.json";

it("GT config and SiteLanguage declare the same locale set", () => {
  const configuredLanguages = [gtConfig.defaultLocale, ...gtConfig.locales].sort();

  assert.deepStrictEqual(configuredLanguages, [...SITE_LANGUAGES].sort());
});

it.effect("translation loading preserves dictionaries across locale variants and the GT Promise adapter", () =>
  Effect.gen(function* () {
    const [english, polish, regionalPolish, fallback, throughPromiseAdapter] = yield* Effect.all([
      loadTranslationsEffect("en"),
      loadTranslationsEffect("pl"),
      loadTranslationsEffect(" PL-pl "),
      loadTranslationsEffect("unsupported"),
      Effect.promise(() => loadTranslations("pl")),
    ]);

    assert.isAbove(Object.keys(english).length, 0);
    assert.isAbove(Object.keys(polish).length, 0);
    assert.deepStrictEqual(regionalPolish, polish);
    assert.deepStrictEqual(fallback, english);
    assert.deepStrictEqual(throughPromiseAdapter, polish);
  })
);

it.effect("explicit localizers render committed message trees and plain strings", () =>
  Effect.gen(function* () {
    const [english, polish] = yield* Effect.all([resolveLocalizer("en"), resolveLocalizer("pl")]);
    const headline = msg`${{ role: "Developer" }} at ${{ company: "Acme" }}`;

    assert.strictEqual(english.language, "en");
    assert.strictEqual(polish.language, "pl");
    assert.strictEqual(english.translate(headline), "Developer at Acme");
    assert.strictEqual(polish.translate(headline), "Developer w Acme");
    assert.strictEqual(english.translate(msg("Contact")), "Contact");
    assert.strictEqual(polish.translate(msg("Contact")), "Kontakt");
  })
);
