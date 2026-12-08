import { assert, it } from "@effect/vitest";
import { getLocale } from "gt-tanstack-start";
import { vi } from "vite-plus/test";
import { requestLanguage } from "../request-language";

vi.mock("gt-tanstack-start", () => ({ getLocale: vi.fn<() => string>(() => "en") }));

const locale = vi.mocked(getLocale);

it("maps a regional request locale to its supported site language", () => {
  locale.mockReturnValue("pl-PL");
  assert.strictEqual(requestLanguage(), "pl");

  locale.mockReturnValue(" EN-us ");
  assert.strictEqual(requestLanguage(), "en");
});

it("falls back to English for an unsupported or missing request locale", () => {
  for (const value of ["de-DE", ""]) {
    locale.mockReturnValue(value);
    assert.strictEqual(requestLanguage(), "en");
  }
});
