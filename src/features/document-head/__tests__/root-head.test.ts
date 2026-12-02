import { assert, it } from "@effect/vitest";
import { rootHead } from "../root-head";
import { homeHead, contactHead, educationHead } from "../page-head";
import { AI_INDEX_LINKS } from "@/domain/links";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";
import { SITE_DESCRIPTION } from "@/domain/site";
import { initializeTranslations, testLocalizer } from "@/testing/translations";

await initializeTranslations();

const SITE_HEAD = rootHead([], testLocalizer("en"));

it("root metadata defaults to noindex and complete page heads explicitly allow indexing", () => {
  assert.include(JSON.stringify(SITE_HEAD.meta), `"content":"${NOINDEX_FOLLOW}"`);
  assert.include(JSON.stringify(SITE_HEAD.meta), SITE_DESCRIPTION);
  // iOS and high-DPI search previews resolve the touch icon site-wide, alongside the SVG favicon
  assert.include(JSON.stringify(SITE_HEAD.links), '"rel":"apple-touch-icon"');
  assert.include(JSON.stringify(SITE_HEAD.links), "https://www.remiforge.dev/avatar.jpg");
  // rel="me" identity links mirror the JSON-LD sameAs profiles for verifiers
  assert.include(JSON.stringify(SITE_HEAD.links), '"rel":"me"');
  assert.include(JSON.stringify(SITE_HEAD.links), "https://github.com/remi-k-work");
  assert.include(JSON.stringify(SITE_HEAD.links), "https://linkedin.com/in/remi-k-work");
  // Site-wide machine-readable discovery: every HTML page advertises the AI index
  assert.include(JSON.stringify(SITE_HEAD.links), "https://www.remiforge.dev/llms.txt");
  // llms.txt auto-discovery link relation
  assert.include(JSON.stringify(SITE_HEAD.links), '"rel":"describedby"');
  // Author attribution as a followable link
  assert.include(JSON.stringify(SITE_HEAD.links), '"rel":"author"');
  assert.include(JSON.stringify(SITE_HEAD.links), "https://www.remiforge.dev/");
  // The sitemap is declared in-document, not only from robots.txt, so a crawler that lands on a
  // page finds the URL list without fetching the crawl directives first
  assert.include(JSON.stringify(SITE_HEAD.links), '"rel":"sitemap"');
  assert.include(JSON.stringify(SITE_HEAD.links), "https://www.remiforge.dev/sitemap.xml");
  // An unmatched URL falls back to this head, and TanStack dedupes `meta` by name/property keeping
  // the leaf's value — so a root-level og:url would survive on exactly the pages that have no head
  // of their own and advertise the homepage as their canonical og:URL
  assert.notInclude(JSON.stringify(SITE_HEAD.meta), '"property":"og:url"');
  assert.notInclude(JSON.stringify(SITE_HEAD.meta), '"name":"twitter:card"');
  // TanStack dedupes link tags only when byte-identical, so a root-level twin alternate would
  // render beside every page's own — advertising the English home twin from a Polish subpage
  assert.notInclude(JSON.stringify(SITE_HEAD.links), '"type":"text/markdown"');

  const indexable = homeHead({ experienceList: [], ...testLocalizer("en") });
  // TanStack reads only top-level meta/links off head results (load-server.js): the shape must stay flat
  assert.isDefined(indexable.meta);
  assert.isDefined(indexable.links);
  assert.include(JSON.stringify(indexable.meta), INDEXABLE_ROBOTS);
  assert.notInclude(JSON.stringify(indexable.meta), "noindex");
  assert.notInclude(JSON.stringify(indexable.meta), '"name":"keywords"');

  const emptyEducation = educationHead({ educationList: [], ...testLocalizer("pl") });
  assert.include(JSON.stringify(emptyEducation.meta), INDEXABLE_ROBOTS);

  const contact = contactHead(testLocalizer("en"));
  assert.include(JSON.stringify(contact.meta), INDEXABLE_ROBOTS);
});

it("root head carries no JSON-LD, so a page's single block is not duplicated", () => {
  // TanStack concatenates the scripts of every match in the chain rather than replacing them, so a
  // root-level graph would render beside a page's own. Asserting the root declares none is what
  // keeps the "exactly one block per page" invariant below from silently regressing.
  assert.notInclude(JSON.stringify(SITE_HEAD), "ld+json");
  // The root still declares the site-wide facts every page shares: icons, identity links, and the
  // AI indexs an unmatched route needs to point AI fetchers at the document graph
  assert.include(JSON.stringify(SITE_HEAD.links), "https://www.remiforge.dev/llms.txt");
});

it("the root publishes every AI index link without misclassifying it as a page alternate", () => {
  for (const link of AI_INDEX_LINKS) assert.include(SITE_HEAD.links, link);
  assert.isFalse(SITE_HEAD.links.some(({ rel, type }) => rel === "alternate" && type === "text/plain"));
});

it("rootHead adds localized not-found metadata while retaining site-wide discovery links", () => {
  const fallback = rootHead([{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }], testLocalizer("pl"));

  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Nie znaleziono"');
  assert.include(JSON.stringify(fallback.meta), NOINDEX_FOLLOW);
  assert.include(JSON.stringify(fallback.links), '"rel":"describedby"');
  assert.include(JSON.stringify(fallback.links), '"rel":"sitemap"');
  assert.notInclude(JSON.stringify(fallback.links), '"rel":"canonical"');
  // A noindex not-found document publishes no JSON-LD
  assert.deepStrictEqual(fallback.scripts, []);
});

it("the not-found head replaces default page metadata instead of relying on TanStack's merge", () => {
  const head = rootHead([{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }], testLocalizer("pl"));
  const rendered = JSON.stringify(head.meta);

  assert.include(rendered, '"title":"Remi Forge ● Nie znaleziono"');
  assert.include(rendered, "Nie znaleziono żądanej strony.");
  assert.include(rendered, NOINDEX_FOLLOW);
  assert.notInclude(rendered, "Remi Forge is a web developer in Rzeszów, Poland");
  assert.strictEqual((rendered.match(/"title":/g) ?? []).length, 1);
  assert.strictEqual((rendered.match(/"name":"description"/g) ?? []).length, 1);
  assert.strictEqual((rendered.match(/"name":"robots"/g) ?? []).length, 1);
});

it("rootHead serves the site-wide head with no scripts when no match is a not-found", () => {
  // The branch every successful SSR page takes: the root contributes its identity and discovery
  // links but no fallback document and, critically, no JSON-LD. TanStack concatenates every
  // match's scripts, so a root-level graph would render beside the page's own single block.
  const head = rootHead([{ loaderData: { language: "en" }, status: "success" }, { status: "success" }], testLocalizer("en"));

  assert.deepStrictEqual(head.scripts, []);
  // No unavailable/not-found fallback copy is merged into a successful page's head
  assert.notInclude(JSON.stringify(head.meta), "Page unavailable");
  assert.notInclude(JSON.stringify(head.meta), "Not Found");
  // The site-wide identity and discovery links ride along unchanged
  assert.include(JSON.stringify(head.links), '"rel":"describedby"');
  assert.include(JSON.stringify(head.links), '"rel":"sitemap"');
  assert.include(JSON.stringify(head.links), '"rel":"me"');
  assert.include(JSON.stringify(head.links), '"rel":"author"');
  // The root's noindex default survives on the happy path too: a leaf head always overrides it
  // by name, while a page that declares no head of its own keeps the safe fallback
  assert.include(JSON.stringify(head.meta), NOINDEX_FOLLOW);
});

it("rootHead recognizes TanStack's internal not-found marker", () => {
  const fallback = rootHead([{ loaderData: { language: "pl" }, status: "success" }, { _notFound: true }], testLocalizer("pl"));

  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Nie znaleziono"');
  assert.include(JSON.stringify(fallback.meta), NOINDEX_FOLLOW);
  assert.notInclude(JSON.stringify(fallback.links), '"rel":"canonical"');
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
