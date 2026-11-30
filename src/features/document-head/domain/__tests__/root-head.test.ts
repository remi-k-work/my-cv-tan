import { assert, it } from "@effect/vitest";
import { rootHead } from "../root-head";
import { homeHead, contactHead, educationHead } from "../page-head";
import { AI_DISCOVERY_LINKS, authorLink, canonicalLink, joinLinkHeader, markdownRepresentationLink, SITEMAP_LINK } from "@/domain/links";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/http";
import { SITE_DESCRIPTION } from "@/domain/site";
import { translationFor } from "@/lib/gt-translations";
import { initializeTranslations } from "@/testing/translations";

// types
import type { LinkTag } from "@/domain/links";

// The error heads resolve their copy through the primed dictionary, so prime before asserting Polish
await initializeTranslations();

// The site-wide head an unmatched or successful document falls back to, read through the public
// boundary rather than the module-internal declaration it copies
const SITE_HEAD = rootHead([]);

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

  const indexable = homeHead({ experienceList: [], ...translationFor("en") });
  // TanStack reads only top-level meta/links off head results (load-server.js): the shape must stay flat
  assert.isDefined(indexable.meta);
  assert.isDefined(indexable.links);
  assert.include(JSON.stringify(indexable.meta), INDEXABLE_ROBOTS);
  assert.notInclude(JSON.stringify(indexable.meta), "noindex");
  assert.notInclude(JSON.stringify(indexable.meta), '"name":"keywords"');

  const emptyEducation = educationHead({ educationList: [], ...translationFor("pl") });
  assert.include(JSON.stringify(emptyEducation.meta), INDEXABLE_ROBOTS);

  const contact = contactHead(translationFor("en"));
  assert.include(JSON.stringify(contact.meta), INDEXABLE_ROBOTS);
});

it("root head carries no JSON-LD, so a page's single block is not duplicated", () => {
  // TanStack concatenates the scripts of every match in the chain rather than replacing them, so a
  // root-level graph would render beside a page's own. Asserting the root declares none is what
  // keeps the "exactly one block per page" invariant below from silently regressing.
  assert.notInclude(JSON.stringify(SITE_HEAD), "ld+json");
  // The root still declares the site-wide facts every page shares: icons, identity links, and the
  // AI discovery documents an unmatched route needs to point AI fetchers at the document graph
  assert.include(JSON.stringify(SITE_HEAD.links), "https://www.remiforge.dev/llms.txt");
});

it("the root publishes every AI discovery link without misclassifying it as a page alternate", () => {
  for (const link of AI_DISCOVERY_LINKS) assert.include(SITE_HEAD.links, link);
  assert.isFalse(SITE_HEAD.links.some(({ rel, type }) => rel === "alternate" && type === "text/plain"));
});

it("rootHead adds localized not-found metadata while retaining site-wide discovery links", () => {
  const fallback = rootHead([{ loaderData: { preferredLanguage: "pl" }, status: "success" }, { status: "notFound" }]);

  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Nie znaleziono"');
  assert.include(JSON.stringify(fallback.meta), NOINDEX_FOLLOW);
  assert.include(JSON.stringify(fallback.links), '"rel":"describedby"');
  assert.include(JSON.stringify(fallback.links), '"rel":"sitemap"');
  assert.notInclude(JSON.stringify(fallback.links), '"rel":"canonical"');
  // A noindex not-found document publishes no JSON-LD
  assert.deepStrictEqual(fallback.scripts, []);
});

it("the not-found head replaces default page metadata instead of relying on TanStack's merge", () => {
  const head = rootHead([{ loaderData: { preferredLanguage: "pl" }, status: "success" }, { status: "notFound" }]);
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
  const head = rootHead([{ loaderData: { preferredLanguage: "en" }, status: "success" }, { status: "success" }]);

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
  const fallback = rootHead([{ loaderData: { preferredLanguage: "pl" }, status: "success" }, { _notFound: true }]);

  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Nie znaleziono"');
  assert.include(JSON.stringify(fallback.meta), NOINDEX_FOLLOW);
  assert.notInclude(JSON.stringify(fallback.links), '"rel":"canonical"');
});

it("rootHead hands every document its own head arrays rather than sharing the site-wide ones", () => {
  // Two documents rendered in one process must not share the arrays their head results expose, or
  // one caller's mutation would reach into another page's meta and links.
  const matches = [{ loaderData: { preferredLanguage: "en" }, status: "success" }] as const;
  const first = rootHead(matches);
  const second = rootHead(matches);

  assert.notStrictEqual(first.meta, second.meta);
  assert.notStrictEqual(first.links, second.links);
  assert.deepStrictEqual(first.meta, second.meta);
  assert.deepStrictEqual(first.links, second.links);

  // The not-found branch replaces the default page identity in fresh arrays too
  const notFound = rootHead([{ loaderData: { preferredLanguage: "en" }, status: "success" }, { status: "notFound" }]);
  assert.notStrictEqual(notFound.meta, first.meta);
  assert.notStrictEqual(notFound.links, first.links);
});

// The two parameters the serializer writes, and nothing else: a link declaring a third would
// have it silently dropped, so the declaration and the emitted header would disagree.
const SERIALIZABLE_PARAMETERS = { type: "type", title: "title" } as const;

// Every link the site publishes, from every declaration that emits one: the site-wide root head,
// the AI-index advertisements, one Markdown representation, and the page-level builders.
const publishedLinks: ReadonlyArray<LinkTag> = [
  ...SITE_HEAD.links,
  markdownRepresentationLink("/index.md"),
  canonicalLink("https://www.remiforge.dev/education"),
  authorLink("https://www.remiforge.dev/"),
  SITEMAP_LINK,
  ...AI_DISCOVERY_LINKS,
];

it("every link the site publishes carries only the two parameters the serializer knows", () => {
  // The parameter set is closed (type, title). Anything else is a compile error at the
  // declaration, but this pins the runtime side of that contract across every emitting site: no
  // link the site publishes reaches a serializer that would drop the parameter silently.
  for (const link of publishedLinks) {
    for (const parameter of Object.keys(link)) {
      if (parameter === "href" || parameter === "rel") continue;
      assert.include(Object.keys(SERIALIZABLE_PARAMETERS), parameter, `${JSON.stringify(link)} declares an unknown parameter "${parameter}"`);
    }
  }

  // And the other direction: a parameter a link does declare survives onto the wire. Walking only
  // the closed set above cannot notice a builder that forgets to forward the value it was handed.
  for (const link of publishedLinks) {
    const header = joinLinkHeader([link]);

    for (const [property, parameter] of Object.entries(SERIALIZABLE_PARAMETERS)) {
      const value = link[property as keyof typeof SERIALIZABLE_PARAMETERS];
      if (value === undefined) {
        assert.notInclude(header, `${parameter}="`, `${JSON.stringify(link)} declares no ${property} but the header emits one`);
        continue;
      }
      assert.include(header, `${parameter}="${value}"`, `${JSON.stringify(link)} loses its ${property} in the header`);
    }
  }
});
