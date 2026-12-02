import { assert, it } from "@effect/vitest";
import { rootHead } from "../root-head";
import { homeHead, contactHead, educationHead } from "../page-head";
import { AI_INDEX_LINKS } from "@/domain/links";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";
import { SITE_DESCRIPTION } from "@/domain/site";
import { initializeTranslations, testLocalizer } from "@/testing/translations";

await initializeTranslations();

const SITE_HEAD = rootHead([], testLocalizer("en"));

it("root metadata defaults to noindex with site-wide discovery links and no JSON-LD", () => {
  const metaJson = JSON.stringify(SITE_HEAD.meta);
  const linksJson = JSON.stringify(SITE_HEAD.links);

  assert.deepStrictEqual(SITE_HEAD.scripts, []);
  assert.include(metaJson, `"content":"${NOINDEX_FOLLOW}"`);
  assert.include(metaJson, SITE_DESCRIPTION);
  assert.notInclude(metaJson, '"property":"og:url"');
  assert.notInclude(metaJson, '"name":"twitter:card"');
  assert.notInclude(metaJson, "Page unavailable");
  assert.notInclude(metaJson, "Not Found");

  assert.include(linksJson, '"rel":"apple-touch-icon"');
  assert.include(linksJson, "https://www.remiforge.dev/avatar.jpg");
  assert.include(linksJson, '"rel":"me"');
  assert.include(linksJson, '"rel":"describedby"');
  assert.include(linksJson, "https://www.remiforge.dev/llms.txt");
  assert.include(linksJson, '"rel":"author"');
  assert.include(linksJson, '"rel":"sitemap"');
  assert.include(linksJson, "https://www.remiforge.dev/sitemap.xml");
  assert.notInclude(linksJson, '"type":"text/markdown"');

  for (const head of [
    homeHead({ experienceList: [], ...testLocalizer("en") }),
    educationHead({ educationList: [], ...testLocalizer("pl") }),
    contactHead(testLocalizer("en")),
  ]) {
    assert.include(JSON.stringify(head.meta), INDEXABLE_ROBOTS);
    assert.notInclude(JSON.stringify(head.meta), "noindex");
  }
});

it("the root publishes every AI index link without misclassifying it as a page alternate", () => {
  for (const link of AI_INDEX_LINKS) assert.include(SITE_HEAD.links, link);
  assert.isFalse(SITE_HEAD.links.some(({ rel, type }) => rel === "alternate" && type === "text/plain"));
});

it("rootHead replaces default page metadata for both status and _notFound not-found markers", () => {
  for (const marker of [{ status: "notFound" }, { _notFound: true }] as const) {
    const fallback = rootHead([{ loaderData: { language: "pl" }, status: "success" }, marker], testLocalizer("pl"));
    const rendered = JSON.stringify(fallback.meta);

    assert.include(rendered, '"title":"Remi Forge ● Nie znaleziono"');
    assert.include(rendered, "Nie znaleziono żądanej strony.");
    assert.include(rendered, NOINDEX_FOLLOW);
    assert.notInclude(rendered, "Remi Forge is a web developer in Rzeszów, Poland");
    assert.strictEqual((rendered.match(/"title":/g) ?? []).length, 1);
    assert.strictEqual((rendered.match(/"name":"description"/g) ?? []).length, 1);
    assert.strictEqual((rendered.match(/"name":"robots"/g) ?? []).length, 1);
    assert.include(JSON.stringify(fallback.links), '"rel":"describedby"');
    assert.include(JSON.stringify(fallback.links), '"rel":"sitemap"');
    assert.notInclude(JSON.stringify(fallback.links), '"rel":"canonical"');
    assert.deepStrictEqual(fallback.scripts, []);
  }
});

it("rootHead hands every document its own head arrays rather than sharing the site-wide ones", () => {
  const matches = [{ loaderData: { language: "en" }, status: "success" }] as const;
  const first = rootHead(matches, testLocalizer("en"));
  const second = rootHead(matches, testLocalizer("en"));

  assert.notStrictEqual(first.meta, second.meta);
  assert.notStrictEqual(first.links, second.links);
  assert.deepStrictEqual(first.meta, second.meta);
  assert.deepStrictEqual(first.links, second.links);

  const notFound = rootHead([{ loaderData: { language: "en" }, status: "success" }, { status: "notFound" }], testLocalizer("en"));
  assert.notStrictEqual(notFound.meta, first.meta);
  assert.notStrictEqual(notFound.links, first.links);
});
