import { assert, it } from "@effect/vitest";
import { m, msg } from "gt-i18n";
import { ConditionStore, createConditionStoreSingleton, getI18nConfig } from "gt-i18n/internal";
import { afterEach, beforeEach } from "vite-plus/test";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

const { setConditionStore } = createConditionStoreSingleton<ConditionStore>("GT condition store is not initialized");

// Keep an active Polish locale so a source localizer that consulted ambient state would return Polish
beforeEach(() => {
  setConditionStore(new ConditionStore({ locale: getI18nConfig().resolveLocale("pl") }));
});

afterEach(() => {
  setConditionStore(new ConditionStore({ locale: getI18nConfig().resolveLocale("en") }));
});

it("formats source message trees with their holes", () => {
  const headline = msg`${{ role: "Developer" }} at ${{ company: "Acme" }}`;

  assert.strictEqual(SOURCE_LOCALIZER.language, "en");
  assert.strictEqual(SOURCE_LOCALIZER.translate(headline), "Developer at Acme");
});

it("never consults committed translations", () => {
  const headline = msg`${{ role: "Developer" }} at ${{ company: "Acme" }}`;

  assert.strictEqual(m(msg("Contact")), "Kontakt");
  assert.strictEqual(SOURCE_LOCALIZER.translate(headline), "Developer at Acme");
  assert.strictEqual(SOURCE_LOCALIZER.translate(msg("Contact")), "Contact");
});
