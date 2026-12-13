import { assert, it } from "@effect/vitest";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { staticPageAddress } from "@/domain/pages";
import { experiencePageAddress } from "@/domain/experience-address";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { canonicalHref, headTitle, metaContent } from "@/testing/head";
import { rootHead, routeHead } from "../route-head";
import { routeMatchState } from "../route-matches";
import type { RouteHeadSpec } from "../route-head";
import type { MatchChain } from "../route-matches";
import { BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, UNAVAILABLE_COPY } from "@/domain/site";

await initializeTranslations();

const headFor = (spec: RouteHeadSpec, matches: MatchChain, language: "en" | "pl") => routeHead(spec, routeMatchState(matches), testLocalizer(language));

it("rootHead publishes localized conservative metadata and replaces its identity for not-found matches", () => {
  const translate = testTranslate("pl");
  const siteHead = rootHead(routeMatchState([]), testLocalizer("pl"));

  assert.strictEqual(headTitle(siteHead), BRANDED_TITLE(translate(HOME_TITLE)));
  assert.strictEqual(metaContent(siteHead, "description"), translate(SITE_DESCRIPTION));
  assert.strictEqual(metaContent(siteHead, "robots"), NOINDEX_FOLLOW);
  assert.isFalse(siteHead.meta.some((tag) => "script:ld+json" in tag));

  for (const marker of [{ status: "notFound" }, { _notFound: true }] as const) {
    const state = routeMatchState([{ loaderData: { language: "pl" }, status: "success" }, marker]);
    const fallback = rootHead(state, testLocalizer("pl"));

    assert.strictEqual(headTitle(fallback), BRANDED_TITLE(translate(NOT_FOUND_COPY.title)));
    assert.strictEqual(metaContent(fallback, "description"), translate(NOT_FOUND_COPY.description));
    assert.strictEqual(metaContent(fallback, "robots"), NOINDEX_FOLLOW);
    assert.isFalse(fallback.links.some(({ rel }) => rel === "canonical"));
  }
});

it("routeHead fails closed on unresolved/error chains and delegates 404s to root", () => {
  const contactAddress = staticPageAddress("/contact");
  // A distinct canonical proves the known-page fallback reads the pair, not the route or match chain
  const pairedAddress = { ...contactAddress, canonical: "https://www.remiforge.dev/paired-contact" };
  const failingChains: ReadonlyArray<{
    readonly spec: RouteHeadSpec;
    readonly matches: MatchChain;
    readonly language: "en" | "pl";
    readonly canonical: string;
  }> = [
    { spec: { page: undefined, address: contactAddress }, matches: [], language: "en", canonical: contactAddress.canonical },
    {
      spec: { page: null, address: contactAddress },
      matches: [{ loaderData: { language: "pl" }, status: "success" }],
      language: "pl",
      canonical: contactAddress.canonical,
    },
    {
      spec: { page: { type: "contact", address: pairedAddress } },
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }],
      language: "pl",
      canonical: pairedAddress.canonical,
    },
  ];

  for (const { spec, matches, language, canonical } of failingChains) {
    const state = routeMatchState(matches);
    const head = routeHead(spec, state, testLocalizer(language));
    const translate = testTranslate(language);

    assert.strictEqual(headTitle(head), BRANDED_TITLE(translate(UNAVAILABLE_COPY.title)));
    assert.strictEqual(metaContent(head, "description"), translate(UNAVAILABLE_COPY.description));
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(state.robots, metaContent(head, "robots"));
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: canonical }]);
    assert.isFalse(head.meta.some((tag) => "script:ld+json" in tag));
  }

  const notFound: RouteHeadSpec = { page: null, address: experiencePageAddress("missing") };
  const matches = [{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }] as const;
  assert.deepStrictEqual(headFor(notFound, matches, "pl"), { meta: [], links: [] });
});

it("successful leaf data publishes the same indexable directive in HTML and HTTP, including through loader-less layouts", () => {
  const matches = [
    { loaderData: { language: "en" }, status: "success" },
    { status: "success" },
    { loaderData: { type: "contact" }, status: "success" },
  ] as const;
  const address = staticPageAddress("/contact");
  const state = routeMatchState(matches);
  const head = routeHead({ page: { type: "contact", address } }, state, testLocalizer("en"));

  assert.strictEqual(state.robots, INDEXABLE_ROBOTS);
  assert.strictEqual(metaContent(head, "robots"), state.robots);
  assert.strictEqual(canonicalHref(head), address.canonical);
});

it("Experience heads reject missing or malformed request identities in HTML and HTTP", () => {
  const address = experiencePageAddress(sampleEmployment.slug);
  const page = { type: "experience", experience: sampleEmployment, address } as const;
  const loaderData = { type: "experience", experience: { slug: sampleEmployment.slug } } as const;

  for (const params of [undefined, {}, { slug: 42 }]) {
    const matches = [
      { loaderData: { language: "en" }, status: "success" },
      { loaderData, params, status: "success" },
    ] as const;
    const state = routeMatchState(matches);
    const head = routeHead({ page }, state, testLocalizer("en"));

    assert.strictEqual(state.robots, NOINDEX_FOLLOW);
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(canonicalHref(head), address.canonical);
    assert.isFalse(head.meta.some((tag) => "script:ld+json" in tag));
  }

  const matches = [
    { loaderData: { language: "en" }, status: "success" },
    { loaderData, params: { slug: sampleEmployment.slug }, status: "success" },
  ] as const;
  assert.strictEqual(routeMatchState(matches).robots, INDEXABLE_ROBOTS);
  assert.strictEqual(metaContent(headFor({ page }, matches, "en"), "robots"), INDEXABLE_ROBOTS);

  const malformedIdentities = [
    { params: { slug: "\uD800" }, loaderData },
    { params: { slug: sampleEmployment.slug }, loaderData: { type: "experience", experience: { slug: "\uD800" } } },
  ] as const;

  for (const identity of malformedIdentities) {
    const malformedMatches = [
      { loaderData: { language: "en" }, status: "success" },
      { ...identity, status: "success" },
    ] as const;

    assert.strictEqual(routeMatchState(malformedMatches).robots, NOINDEX_FOLLOW);
    assert.strictEqual(metaContent(headFor({ page }, malformedMatches, "en"), "robots"), NOINDEX_FOLLOW);
  }
});

it("routeMatchState resolves only the root loader locale and projects each match chain once", () => {
  const matches = [{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }] as const;
  const state = routeMatchState(matches);

  assert.strictEqual(state.language, "pl");
  assert.strictEqual(routeMatchState(matches), state);
  assert.strictEqual(routeMatchState([{ loaderData: { language: "de" } }]).language, "en");
  assert.strictEqual(routeMatchState([]).language, "en");
});
