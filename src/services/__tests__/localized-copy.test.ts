// The translation service the HTML head and JSON-LD builders read: `resolve` primes the
// process-local cache and `translate` reads it synchronously. The cache is module state shared by
// the whole worker, so the tests establish it in order: identity before priming, then priming.

import { assert, describe, it } from "@effect/vitest";
import { Effect } from "effect";
import { initializeGT } from "gt-tanstack-start";
import gtConfig from "../../../gt.config.json";
import { loadTranslations, translateFor } from "@/lib/gt-translations";
import { LocalizedCopy, primeLocalizedCopy } from "@/services/localized-copy";

// Initializes the GT runtime the way the router does, so resolving a language reads the same
// committed dictionary a request does
initializeGT({ ...gtConfig, loadTranslations, _reload: () => {} });

it("reads the English source for a language that has not been resolved", () => {
  // Before a request primes the cache, every language reads as identity — the safe English fallback
  assert.strictEqual(translateFor("pl")("Home"), "Home");
  assert.strictEqual(translateFor("en")("Home"), "Home");
});

it("primeLocalizedCopy binds the synchronous read before any head() runs", async () => {
  // The root loader awaits this for the language it negotiated, so the very function it gets back
  // is the one every head and JSON-LD builder later reads synchronously
  const primed = await primeLocalizedCopy("pl");

  assert.strictEqual(translateFor("pl"), primed);
  assert.strictEqual(primed("Home"), "Dom");
  assert.strictEqual(primed("Contact"), "Kontakt");
});

describe("LocalizedCopy", () => {
  it.effect("resolve hands back the primed translate instead of rebuilding it", () =>
    Effect.gen(function* () {
      const localized = yield* LocalizedCopy;
      const first = yield* localized.resolve("pl");
      const second = yield* localized.resolve("pl");

      // The committed dictionaries are static, so resolving again must reuse the same function
      assert.strictEqual(first, translateFor("pl"));
      assert.strictEqual(second, first);
      assert.strictEqual(localized.translate("pl"), first);
      assert.strictEqual(first("Home"), "Dom");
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
