import { assert, it } from "@effect/vitest";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { pageAddress } from "@/domain/page-addresses";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { canonicalHref, headTitle, metaContent } from "@/testing/head";
import { headLanguage, headRobots, rootHead, routeHead } from "../route-head";
import type { RouteHeadSpec } from "../route-head";
import { BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, UNAVAILABLE_COPY } from "@/domain/site";

await initializeTranslations();

const addressOf = <Path extends string>(path: Path) => pageAddress(path, `${path}.md`);

it("rootHead publishes localized conservative metadata and replaces its identity for not-found matches", () => {
  const translate = testTranslate("pl");
  const siteHead = rootHead([], testLocalizer("pl"));

  assert.strictEqual(headTitle(siteHead), BRANDED_TITLE(translate(HOME_TITLE)));
  assert.strictEqual(metaContent(siteHead, "description"), translate(SITE_DESCRIPTION));
  assert.strictEqual(metaContent(siteHead, "robots"), NOINDEX_FOLLOW);
  assert.isFalse(siteHead.meta.some((tag) => "script:ld+json" in tag));

  for (const marker of [{ status: "notFound" }, { _notFound: true }] as const) {
    const fallback = rootHead([{ loaderData: { language: "pl" }, status: "success" }, marker], testLocalizer("pl"));

    assert.strictEqual(headTitle(fallback), BRANDED_TITLE(translate(NOT_FOUND_COPY.title)));
    assert.strictEqual(metaContent(fallback, "description"), translate(NOT_FOUND_COPY.description));
    assert.strictEqual(metaContent(fallback, "robots"), NOINDEX_FOLLOW);
    assert.isFalse(fallback.links.some(({ rel }) => rel === "canonical"));
  }
});

it("routeHead fails closed on unresolved/error chains and delegates 404s to root", () => {
  const failingChains: ReadonlyArray<RouteHeadSpec & { readonly language: "en" | "pl" }> = [
    { page: undefined, matches: [], address: addressOf("/contact"), language: "en" },
    {
      page: null,
      matches: [{ loaderData: { language: "pl" }, status: "success" }],
      address: addressOf("/contact"),
      language: "pl",
    },
    {
      page: { type: "contact", address: addressOf("/contact") },
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }],
      language: "pl",
    },
  ];

  for (const spec of failingChains) {
    const { matches, language } = spec;
    const head = routeHead(spec, testLocalizer(language));
    const translate = testTranslate(language);
    const canonical = spec.page === null || spec.page === undefined ? spec.address.canonical : spec.page.address.canonical;

    assert.strictEqual(headTitle(head), BRANDED_TITLE(translate(UNAVAILABLE_COPY.title)));
    assert.strictEqual(metaContent(head, "description"), translate(UNAVAILABLE_COPY.description));
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(headRobots(matches), metaContent(head, "robots"));
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: canonical }]);
    assert.isFalse(head.meta.some((tag) => "script:ld+json" in tag));
  }

  const notFound: RouteHeadSpec = {
    page: null,
    matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }],
    address: addressOf("/missing"),
  };
  assert.deepStrictEqual(routeHead(notFound, testLocalizer("pl")), { meta: [], links: [] });
});

it("successful leaf data publishes the same indexable directive in HTML and HTTP, including through loader-less layouts", () => {
  const matches = [
    { loaderData: { language: "en" }, status: "success" },
    { status: "success" },
    { loaderData: { type: "contact" }, status: "success" },
  ] as const;
  const address = addressOf("/contact");
  const head = routeHead({ page: { type: "contact", address }, matches }, testLocalizer("en"));

  assert.strictEqual(headRobots(matches), INDEXABLE_ROBOTS);
  assert.strictEqual(metaContent(head, "robots"), headRobots(matches));
  assert.strictEqual(canonicalHref(head), address.canonical);
});

it("headLanguage resolves only the root loader locale", () => {
  assert.strictEqual(headLanguage([{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }]), "pl");
  assert.strictEqual(headLanguage([{ loaderData: { language: "de" } }]), "en");
  assert.strictEqual(headLanguage([]), "en");
});
