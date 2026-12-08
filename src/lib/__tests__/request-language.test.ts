import { assert, it } from "@effect/vitest";
import { requestLanguage } from "../request-language";

it("maps a regional request locale to its supported site language", () => {
  assert.strictEqual(
    requestLanguage(() => "pl-PL"),
    "pl"
  );
  assert.strictEqual(
    requestLanguage(() => " EN-us "),
    "en"
  );
});

it("falls back to English for an unsupported or missing request locale", () => {
  for (const value of ["de-DE", ""]) {
    assert.strictEqual(
      requestLanguage(() => value),
      "en"
    );
  }
});
