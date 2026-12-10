import { assert, it } from "@effect/vitest";
import { SITE_LANGUAGES } from "@/domain/language";
import gtConfig from "../../../gt.config.json";

it("GT config and SiteLanguage declare the same locale set", () => {
  const configuredLanguages = [gtConfig.defaultLocale, ...gtConfig.locales].sort();

  assert.deepStrictEqual(configuredLanguages, [...SITE_LANGUAGES].sort());
});
