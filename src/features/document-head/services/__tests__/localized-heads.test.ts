import { assert, it } from "@effect/vitest";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { staticPageAddress } from "@/domain/pages";
import { experiencePageAddress } from "@/domain/experience-address";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { canonicalHref, headTitle, metaContent, twinHref } from "@/testing/head";
import { localizedHeads } from "../localized-heads";
import { routeMatchState } from "../../domain/route-matches";
import type { RouteHeadInput } from "../localized-heads";
import type { PageContent } from "../../domain/page-content";
import type { MatchChain } from "../../domain/route-matches";
import { BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, UNAVAILABLE_COPY } from "@/domain/site";

await initializeTranslations();

const headsFor = (language: "en" | "pl") => localizedHeads(testLocalizer(language));
const headFor = <Content extends PageContent>(input: Omit<RouteHeadInput<Content>, "state">, matches: MatchChain, language: "en" | "pl") =>
  headsFor(language).route({ ...input, state: routeMatchState(matches) });

it("the root head publishes localized conservative metadata and replaces its identity for not-found matches", () => {
  const translate = testTranslate("pl");
  const siteHead = headsFor("pl").root(routeMatchState([]));

  assert.strictEqual(headTitle(siteHead), BRANDED_TITLE(translate(HOME_TITLE)));
  assert.strictEqual(metaContent(siteHead, "description"), translate(SITE_DESCRIPTION));
  assert.strictEqual(metaContent(siteHead, "robots"), NOINDEX_FOLLOW);
  assert.isFalse(siteHead.meta.some((tag) => "script:ld+json" in tag));

  for (const marker of [{ status: "notFound" }, { _notFound: true }] as const) {
    const state = routeMatchState([{ loaderData: { language: "pl" }, status: "success" }, marker]);
    const fallback = headsFor("pl").root(state);

    assert.strictEqual(headTitle(fallback), BRANDED_TITLE(translate(NOT_FOUND_COPY.title)));
    assert.strictEqual(metaContent(fallback, "description"), translate(NOT_FOUND_COPY.description));
    assert.strictEqual(metaContent(fallback, "robots"), NOINDEX_FOLLOW);
    assert.isFalse(fallback.links.some(({ rel }) => rel === "canonical"));
  }
});

it("the route head fails closed on unresolved/error chains and delegates 404s to root", () => {
  const contactAddress = staticPageAddress("/contact");
  // A distinct canonical proves the known-page fallback reads the pair, not the route or match chain
  const pairedAddress = { ...contactAddress, canonical: "https://www.remiforge.dev/paired-contact" };
  const failingChains: ReadonlyArray<{
    readonly spec: Omit<RouteHeadInput<{ readonly type: "contact" }>, "state">;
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
    const state = routeMatchState(matches);
    const head = headsFor(language).route({ ...spec, state });
    const translate = testTranslate(language);

    assert.strictEqual(headTitle(head), BRANDED_TITLE(translate(UNAVAILABLE_COPY.title)));
    assert.strictEqual(metaContent(head, "description"), translate(UNAVAILABLE_COPY.description));
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(state.robots, metaContent(head, "robots"));
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: canonical }]);
    assert.isFalse(head.meta.some((tag) => "script:ld+json" in tag));
  }

  const notFound = { page: null, address: experiencePageAddress("missing") } as const;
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
  const head = headsFor("en").route({ page: { type: "contact" }, address, state });

  assert.strictEqual(state.robots, INDEXABLE_ROBOTS);
  assert.strictEqual(metaContent(head, "robots"), state.robots);
  assert.strictEqual(canonicalHref(head), address.canonical);
});

it("Experience heads reject missing or malformed request identities in HTML and HTTP", () => {
  const address = experiencePageAddress(sampleEmployment.slug);
  const page = { type: "experience", experience: sampleEmployment } as const;
  const loaderData = { type: "experience", experience: { slug: sampleEmployment.slug } } as const;

  for (const params of [undefined, {}, { slug: 42 }]) {
    const matches = [
      { loaderData: { language: "en" }, status: "success" },
      { loaderData, params, status: "success" },
    ] as const;
    const state = routeMatchState(matches);
    const head = headsFor("en").route({ page, address, state });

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
  assert.strictEqual(metaContent(headFor({ page, address }, matches, "en"), "robots"), INDEXABLE_ROBOTS);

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
    assert.strictEqual(metaContent(headFor({ page, address }, malformedMatches, "en"), "robots"), NOINDEX_FOLLOW);
  }
});

it("localizedHeads reuses immutable metadata without sharing request-specific addresses", () => {
  const heads = headsFor("pl");
  const success = routeMatchState([{ loaderData: { language: "pl" }, status: "success" }]);
  const failure = routeMatchState([{ loaderData: { language: "pl" }, status: "success" }, { status: "error" }]);
  const notFound = routeMatchState([{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }]);

  const root = heads.root(success);
  assert.strictEqual(heads.root(success), root);
  assert.notStrictEqual(heads.root(notFound), root);
  assert.strictEqual(heads.root(notFound), heads.root(notFound));

  const contact = heads.route({ page: null, address: staticPageAddress("/contact"), state: failure });
  const education = heads.route({ page: null, address: staticPageAddress("/education"), state: failure });
  assert.strictEqual(contact.meta, education.meta);
  assert.notStrictEqual(contact, education);
  assert.strictEqual(canonicalHref(contact), staticPageAddress("/contact").canonical);
  assert.strictEqual(canonicalHref(education), staticPageAddress("/education").canonical);
  assert.strictEqual(
    heads.route({ page: null, address: staticPageAddress("/contact"), state: notFound }),
    heads.route({ page: null, address: staticPageAddress("/education"), state: notFound })
  );
});

it("indexable heads reuse stable loaded content without retaining a different page address", () => {
  const heads = headsFor("en");
  const state = routeMatchState([
    { loaderData: { language: "en" }, status: "success" },
    { loaderData: { type: "overview" }, status: "success" },
  ]);
  const address = staticPageAddress("/");
  const overview = { type: "overview", experienceList: [sampleEmployment] } as const;
  const home = heads.route({ page: overview, address, state });

  assert.strictEqual(heads.route({ page: { ...overview }, address, state }), home);
  assert.notStrictEqual(heads.route({ page: { ...overview, experienceList: [...overview.experienceList] }, address, state }), home);

  const experienceAddress = experiencePageAddress(sampleEmployment.slug);
  const experience = { type: "experience", experience: sampleEmployment } as const;
  const detail = heads.route({ page: experience, address: experienceAddress, state });
  assert.strictEqual(heads.route({ page: { ...experience }, address: experiencePageAddress(sampleEmployment.slug), state }), detail);

  const alternateAddress = {
    ...experienceAddress,
    canonical: "https://www.remiforge.dev/alternate-role",
    twinUrl: "https://www.remiforge.dev/alternate-role.md",
  };
  const alternate = heads.route({ page: experience, address: alternateAddress, state });
  assert.notStrictEqual(alternate, detail);
  assert.strictEqual(canonicalHref(alternate), alternateAddress.canonical);
  assert.strictEqual(twinHref(alternate), alternateAddress.twinUrl);
});

it("routeMatchState resolves only the root loader locale and projects each match chain once", () => {
  const matches = [{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }] as const;
  const state = routeMatchState(matches);

  assert.strictEqual(state.language, "pl");
  assert.strictEqual(routeMatchState(matches), state);
  assert.strictEqual(routeMatchState([{ loaderData: { language: "de" } }]).language, "en");
  assert.strictEqual(routeMatchState([]).language, "en");
});
