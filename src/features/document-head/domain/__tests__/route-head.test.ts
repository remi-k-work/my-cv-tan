import { assert, it } from "@effect/vitest";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { staticPageAddress } from "@/domain/pages";
import { experiencePageAddress } from "@/domain/experience-address";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { canonicalHref, headTitle, metaContent } from "@/testing/head";
import { rootHead, routeHead } from "../route-head";
import { headLanguage, headRobots } from "../route-matches";
import type { RouteHeadSpec } from "../route-head";
import { BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, UNAVAILABLE_COPY } from "@/domain/site";

await initializeTranslations();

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
  const contactAddress = staticPageAddress("/contact");
  // A distinct canonical proves the known-page fallback reads the pair, not the route or match chain
  const pairedAddress = { ...contactAddress, canonical: "https://www.remiforge.dev/paired-contact" };
  const failingChains: ReadonlyArray<{ readonly spec: RouteHeadSpec; readonly language: "en" | "pl"; readonly canonical: string }> = [
    { spec: { page: undefined, matches: [], address: contactAddress }, language: "en", canonical: contactAddress.canonical },
    {
      spec: { page: null, matches: [{ loaderData: { language: "pl" }, status: "success" }], address: contactAddress },
      language: "pl",
      canonical: contactAddress.canonical,
    },
    {
      spec: {
        page: { type: "contact", address: pairedAddress },
        matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }],
      },
      language: "pl",
      canonical: pairedAddress.canonical,
    },
  ];

  for (const { spec, language, canonical } of failingChains) {
    const head = routeHead(spec, testLocalizer(language));
    const translate = testTranslate(language);

    assert.strictEqual(headTitle(head), BRANDED_TITLE(translate(UNAVAILABLE_COPY.title)));
    assert.strictEqual(metaContent(head, "description"), translate(UNAVAILABLE_COPY.description));
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(headRobots(spec.matches), metaContent(head, "robots"));
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: canonical }]);
    assert.isFalse(head.meta.some((tag) => "script:ld+json" in tag));
  }

  const notFound: RouteHeadSpec = {
    page: null,
    matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }],
    address: experiencePageAddress("missing"),
  };
  assert.deepStrictEqual(routeHead(notFound, testLocalizer("pl")), { meta: [], links: [] });
});

it("successful leaf data publishes the same indexable directive in HTML and HTTP, including through loader-less layouts", () => {
  const matches = [
    { loaderData: { language: "en" }, status: "success" },
    { status: "success" },
    { loaderData: { type: "contact" }, status: "success" },
  ] as const;
  const address = staticPageAddress("/contact");
  const head = routeHead({ page: { type: "contact", address }, matches }, testLocalizer("en"));

  assert.strictEqual(headRobots(matches), INDEXABLE_ROBOTS);
  assert.strictEqual(metaContent(head, "robots"), headRobots(matches));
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
    const head = routeHead({ page, matches }, testLocalizer("en"));

    assert.strictEqual(headRobots(matches), NOINDEX_FOLLOW);
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(canonicalHref(head), address.canonical);
    assert.isFalse(head.meta.some((tag) => "script:ld+json" in tag));
  }

  const matches = [
    { loaderData: { language: "en" }, status: "success" },
    { loaderData, params: { slug: sampleEmployment.slug }, status: "success" },
  ] as const;
  assert.strictEqual(headRobots(matches), INDEXABLE_ROBOTS);
  assert.strictEqual(metaContent(routeHead({ page, matches }, testLocalizer("en")), "robots"), INDEXABLE_ROBOTS);

  const malformedIdentities = [
    { params: { slug: "\uD800" }, loaderData },
    { params: { slug: sampleEmployment.slug }, loaderData: { type: "experience", experience: { slug: "\uD800" } } },
  ] as const;

  for (const identity of malformedIdentities) {
    const malformedMatches = [
      { loaderData: { language: "en" }, status: "success" },
      { ...identity, status: "success" },
    ] as const;

    assert.strictEqual(headRobots(malformedMatches), NOINDEX_FOLLOW);
    assert.strictEqual(metaContent(routeHead({ page, matches: malformedMatches }, testLocalizer("en")), "robots"), NOINDEX_FOLLOW);
  }
});

it("headLanguage resolves only the root loader locale", () => {
  assert.strictEqual(headLanguage([{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }]), "pl");
  assert.strictEqual(headLanguage([{ loaderData: { language: "de" } }]), "en");
  assert.strictEqual(headLanguage([]), "en");
});
