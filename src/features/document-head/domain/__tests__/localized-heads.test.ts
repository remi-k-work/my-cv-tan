import { assert, it } from "@effect/vitest";
import { Array } from "effect";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { staticPageAddress } from "@/domain/pages";
import { experiencePageAddress } from "@/domain/experience-address";
import { sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { canonicalHref, headTitle, metaContent, twinHref } from "@/testing/head";
import { localizedHeads } from "../localized-heads";
import { routePageFacts } from "../route-page-facts";
import type { RouteHeadInput } from "../route-page-facts";
import type { MatchChain } from "../route-page-facts";
import { BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION } from "@/domain/site";
import { UNAVAILABLE_COPY } from "@/features/unavailable-fallback/domain/page-head";

await initializeTranslations();

const headsFor = (language: "en" | "pl") => localizedHeads(testLocalizer(language));

it("the root head publishes localized conservative metadata and replaces its identity for not-found matches", () => {
  const translate = testTranslate("pl");
  const siteHead = headsFor("pl").root(routePageFacts([]).state);

  assert.strictEqual(headTitle(siteHead), BRANDED_TITLE(translate(HOME_TITLE)));
  assert.strictEqual(metaContent(siteHead, "description"), translate(SITE_DESCRIPTION));
  assert.strictEqual(metaContent(siteHead, "robots"), NOINDEX_FOLLOW);
  assert.isFalse(Array.some(siteHead.meta, (tag) => "script:ld+json" in tag));

  for (const marker of [{ status: "notFound" }, { _notFound: true }] as const) {
    const state = routePageFacts([{ loaderData: { language: "pl" }, status: "success" }, marker]).state;
    const fallback = headsFor("pl").root(state);

    assert.strictEqual(headTitle(fallback), BRANDED_TITLE(translate(NOT_FOUND_COPY.title)));
    assert.strictEqual(metaContent(fallback, "description"), translate(NOT_FOUND_COPY.description));
    assert.strictEqual(metaContent(fallback, "robots"), NOINDEX_FOLLOW);
    assert.isFalse(Array.some(fallback.links, ({ rel }) => rel === "canonical"));
  }
});

it("the route head fails closed on unresolved/error chains and delegates 404s to root", () => {
  const contactAddress = staticPageAddress("/contact");
  // A distinct canonical proves the known-page fallback reads the pair, not the route or match chain
  const pairedAddress = { ...contactAddress, canonical: "https://www.remiforge.dev/paired-contact" };
  const failingChains: ReadonlyArray<{
    readonly spec: RouteHeadInput<{ readonly type: "contact" }>;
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
      spec: { page: { type: "contact" }, address: pairedAddress },
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }],
      language: "pl",
      canonical: pairedAddress.canonical,
    },
  ];

  for (const { spec, matches, language, canonical } of failingChains) {
    const state = routePageFacts(matches).state;
    const head = headsFor(language).route({ ...spec, state });
    const translate = testTranslate(language);

    assert.strictEqual(headTitle(head), BRANDED_TITLE(translate(UNAVAILABLE_COPY.title)));
    assert.strictEqual(metaContent(head, "description"), translate(UNAVAILABLE_COPY.description));
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: canonical }]);
    assert.isFalse(Array.some(head.meta, (tag) => "script:ld+json" in tag));
  }

  const address = experiencePageAddress("missing");
  const matches = [{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }] as const;
  const state = routePageFacts(matches).state;
  assert.deepStrictEqual(headsFor("pl").route({ page: null, address, state }), { meta: [], links: [] });
});

it("successful leaf data publishes indexable metadata through loader-less layouts", () => {
  const matches = [
    { loaderData: { language: "en" }, status: "success" },
    { status: "success" },
    { loaderData: { type: "contact" }, status: "success" },
  ] as const;
  const address = staticPageAddress("/contact");
  const state = routePageFacts(matches).state;
  const head = headsFor("en").route({ page: { type: "contact" }, address, state });

  assert.isTrue(state.indexable);
  assert.strictEqual(metaContent(head, "robots"), INDEXABLE_ROBOTS);
  assert.strictEqual(canonicalHref(head), address.canonical);
});

it("cached overview heads reuse fresh value-equal content and rebuild when either publication group changes", () => {
  const heads = headsFor("en");
  const address = staticPageAddress("/");
  const state = { language: "en", notFound: false, indexable: true } as const;
  const originalProject = { ...samplePortfolio, slug: "original-project" };
  const publication = () => ({ employment: [{ ...sampleEmployment }], portfolio: [{ ...originalProject }] });
  const first = heads.route({ page: { type: "overview", ...publication() }, address, state });
  const repeated = heads.route({ page: { type: "overview", ...publication() }, address, state });

  const employmentHeads = headsFor("en");
  const beforeEmploymentChange = employmentHeads.route({ page: { type: "overview", ...publication() }, address, state });
  const changedEmployment = employmentHeads.route({
    page: { type: "overview", ...publication(), employment: [] },
    address,
    state,
  });

  const replacement = { ...samplePortfolio, slug: "replacement-project" };
  const portfolioHeads = headsFor("en");
  const beforePortfolioChange = portfolioHeads.route({ page: { type: "overview", ...publication() }, address, state });
  const changedPortfolio = portfolioHeads.route({
    page: { type: "overview", ...publication(), portfolio: [replacement] },
    address,
    state,
  });

  assert.strictEqual(repeated, first);
  assert.notStrictEqual(changedEmployment, beforeEmploymentChange);
  assert.notStrictEqual(changedPortfolio, beforePortfolioChange);
  assert.include(JSON.stringify(changedPortfolio.meta), experiencePageAddress(replacement.slug).canonical);
  assert.notInclude(JSON.stringify(changedPortfolio.meta), experiencePageAddress(originalProject.slug).canonical);
});

it("cached page heads reuse loaded content without retaining a different page address", () => {
  const heads = headsFor("en");
  const address = experiencePageAddress(sampleEmployment.slug);
  const page = { type: "experience", experience: sampleEmployment } as const;
  const state = routePageFacts([
    { loaderData: { language: "en" }, status: "success" },
    { loaderData: { type: "experience", experience: { slug: sampleEmployment.slug } }, params: { slug: sampleEmployment.slug }, status: "success" },
  ]).state;
  const detail = heads.route({ page, address, state });
  assert.strictEqual(heads.route({ page, address, state }), detail);

  const alternateAddress = {
    ...address,
    canonical: "https://www.remiforge.dev/alternate-role",
    twinUrl: "https://www.remiforge.dev/alternate-role.md",
  };
  const alternate = heads.route({ page, address: alternateAddress, state });

  assert.strictEqual(canonicalHref(detail), address.canonical);
  assert.strictEqual(canonicalHref(alternate), alternateAddress.canonical);
  assert.strictEqual(twinHref(alternate), alternateAddress.twinUrl);
  assert.strictEqual(heads.route({ page, address: alternateAddress, state }), alternate);
});
