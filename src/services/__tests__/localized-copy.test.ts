// The translation service the HTML head and JSON-LD builders read: `resolve` primes the
// process-local cache and `translate` reads it synchronously. The cache is module state shared by
// the whole worker, so the tests establish it in order: identity before priming, then priming.

import { assert, describe, it } from "@effect/vitest";
import { Effect } from "effect";
import { initializeGT } from "gt-tanstack-start";
import gtConfig from "../../../gt.config.json";
import { loadTranslations, translateFor } from "@/lib/gt-translations";
import { LocalizedCopy } from "@/services/localized-copy";

// Initializes the GT runtime the way the router does, so resolving a language reads the same
// committed dictionary a request does
initializeGT({ ...gtConfig, loadTranslations, _reload: () => {} });

it("reads the English source for a language that has not been resolved", () => {
  // Before a request primes the cache, every language reads as identity — the safe English fallback
  assert.strictEqual(translateFor("pl")("Home"), "Home");
  assert.strictEqual(translateFor("en")("Home"), "Home");
});

describe("LocalizedCopy", () => {
  it.effect("resolve primes the language and translate reads it back synchronously", () =>
    Effect.gen(function* () {
      const localized = yield* LocalizedCopy;
      const resolved = yield* localized.resolve("pl");

      assert.strictEqual(resolved("Home"), "Dom");
      // The synchronous read is the very function resolve produced, so head() cannot diverge
      assert.strictEqual(localized.translate("pl"), resolved);
      assert.strictEqual(localized.translate("pl")("Contact"), "Kontakt");
    }).pipe(Effect.provide(LocalizedCopy.layer))
  );

  it.effect("resolve reuses the cached translate instead of resolving again", () =>
    Effect.gen(function* () {
      const localized = yield* LocalizedCopy;
      const first = yield* localized.resolve("pl");
      const second = yield* localized.resolve("pl");

      // The committed dictionaries are static, so the second resolve must not rebuild the function
      assert.strictEqual(second, first);
    }).pipe(Effect.provide(LocalizedCopy.layer))
  );

  it.effect("primes each language independently", () =>
    Effect.gen(function* () {
      const localized = yield* LocalizedCopy;
      const en = yield* localized.resolve("en");

      // English resolves to the source strings; Polish keeps its own cached translate
      assert.strictEqual(en("Home"), "Home");
      assert.strictEqual(localized.translate("pl")("Home"), "Dom");
    }).pipe(Effect.provide(LocalizedCopy.layer))
  );
});
