// Direct unit tests for the static page catalogue and copy resolver
import { Record } from "effect";
import { assert, it } from "@effect/vitest";
import { STATIC_PAGES, localizedStaticPage } from "@/domain/pages";
import { HOME_PATH, EDUCATION_PATH, CONTACT_PATH, META_DESCRIPTION_LENGTH } from "@/domain/constants";
import { SITE_LANGUAGES } from "@/domain/language";
import { BRANDED_TITLE } from "@/domain/site";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";

await initializeTranslations();

it("resolves localized copy for every static page path", () => {
  for (const pagePath of Record.keys(STATIC_PAGES)) {
    for (const language of SITE_LANGUAGES) {
      const translate = testTranslate(language);
      const copy = localizedStaticPage(pagePath, testLocalizer(language));

      assert.strictEqual(copy.path, pagePath);
      assert.strictEqual(copy.mdHref, STATIC_PAGES[pagePath].mdHref);
      assert.strictEqual(copy.type, STATIC_PAGES[pagePath].type);
      assert.strictEqual(copy.language, language);
      assert.strictEqual(copy.canonical, `https://www.remiforge.dev${pagePath}`);
      assert.strictEqual(copy.heading, translate(STATIC_PAGES[pagePath].copy.heading));
      assert.strictEqual(copy.title, translate(STATIC_PAGES[pagePath].copy.title));
      assert.strictEqual(copy.lead, translate(STATIC_PAGES[pagePath].copy.lead));
      assert.strictEqual(copy.description, translate(STATIC_PAGES[pagePath].copy.description));
    }
  }
});

it("catalogue declares exactly the three static page paths", () => {
  assert.deepStrictEqual(Record.keys(STATIC_PAGES), [HOME_PATH, EDUCATION_PATH, CONTACT_PATH]);
});

it("every static page description and branded title fits within SEO snippet limits across all languages", () => {
  for (const pagePath of Record.keys(STATIC_PAGES)) {
    for (const language of SITE_LANGUAGES) {
      const translate = testTranslate(language);
      const { title, description } = STATIC_PAGES[pagePath].copy;
      assert.isAtMost(translate(description).length, META_DESCRIPTION_LENGTH, `${pagePath} (${language}) description exceeds ${META_DESCRIPTION_LENGTH}`);
      assert.isBelow(BRANDED_TITLE(translate(title)).length, META_DESCRIPTION_LENGTH, `${pagePath} (${language}) branded title is too long`);
    }
  }
});
