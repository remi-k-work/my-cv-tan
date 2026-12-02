import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { Translations } from "@/services/translations";
import "@/testing/translations";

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
