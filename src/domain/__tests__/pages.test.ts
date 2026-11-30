// Direct unit tests for the static page catalogue and copy resolver
// `staticPageCopy` is the single source of truth for localized static page SEO data,
// shared by HTML heads, Markdown twins, and the sitemap

import { assert, it } from "@effect/vitest";
import { STATIC_PAGES, STATIC_PAGE_PATHS, pageHeading, staticPageCopy } from "@/domain/pages";
import { HOME_PATH, EDUCATION_PATH, CONTACT_PATH, META_DESCRIPTION_LENGTH } from "@/domain/constants";
import { SITE_LANGUAGES } from "@/domain/language";
import { BRANDED_TITLE } from "@/domain/site";
import { translateFor } from "@/lib/gt-translations";
import { initializeTranslations } from "@/testing/translations";

// The catalogue stores one English source per page; resolve the committed dictionaries up front so
// these tests read the same translations a request's primed root loader does
await initializeTranslations();

it("resolves localized copy for every static page path", () => {
  for (const pagePath of STATIC_PAGE_PATHS) {
    for (const language of SITE_LANGUAGES) {
      const translate = translateFor(language);
      const copy = staticPageCopy(pagePath, { preferredLanguage: language, translate });

      assert.strictEqual(copy.path, pagePath);
      assert.strictEqual(copy.mdHref, STATIC_PAGES[pagePath].mdHref);
      assert.strictEqual(copy.type, STATIC_PAGES[pagePath].type);
      assert.strictEqual(copy.preferredLanguage, language);
      assert.strictEqual(copy.canonical, `https://www.remiforge.dev${pagePath}`);
      assert.strictEqual(copy.heading, translate(STATIC_PAGES[pagePath].copy.heading));
      assert.strictEqual(copy.title, translate(STATIC_PAGES[pagePath].copy.title));
      assert.strictEqual(copy.intro, translate(STATIC_PAGES[pagePath].copy.intro));
      assert.strictEqual(copy.description, translate(STATIC_PAGES[pagePath].copy.description));
    }
  }
});

it("reads the catalogue heading for the visible page", () => {
  // The route reads the same primed dictionary the head does; unprimed English reads the source
  assert.strictEqual(pageHeading(HOME_PATH, "en"), STATIC_PAGES[HOME_PATH].copy.heading);
  assert.strictEqual(pageHeading(HOME_PATH, "pl"), translateFor("pl")(STATIC_PAGES[HOME_PATH].copy.heading));
});

it("catalogue declares exactly the three static page paths", () => {
  assert.deepStrictEqual(STATIC_PAGE_PATHS, [HOME_PATH, EDUCATION_PATH, CONTACT_PATH]);
});

it("every static page description and branded title fits within SEO snippet limits across all languages", () => {
  for (const pagePath of STATIC_PAGE_PATHS) {
    // The English source is one value; every dictionary translation must still fit the same cap
    for (const language of SITE_LANGUAGES) {
      const translate = translateFor(language);
      const { title, description } = STATIC_PAGES[pagePath].copy;
      assert.isAtMost(translate(description).length, META_DESCRIPTION_LENGTH, `${pagePath} (${language}) description exceeds ${META_DESCRIPTION_LENGTH}`);
      assert.isBelow(BRANDED_TITLE(translate(title)).length, META_DESCRIPTION_LENGTH, `${pagePath} (${language}) branded title is too long`);
    }
  }
});
