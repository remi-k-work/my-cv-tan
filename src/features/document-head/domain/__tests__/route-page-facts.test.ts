import { assert, it } from "@effect/vitest";
import { Option, Schema } from "effect";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { sampleEducation, sampleEmployment } from "@/testing/fixtures";
import { PageContent, routePageFacts } from "../route-page-facts";
import type { PageAddress } from "@/domain/page-addresses";
import type { MatchChain, RouteMatchState, RoutePage } from "../route-page-facts";

const root = { routeId: "__root__", fullPath: "/", loaderData: { language: "en" }, status: "success" } as const;
const homeLeaf = { routeId: "/{-$slug}", fullPath: "/{-$slug}", params: {}, status: "success" } as const;

const unavailable = {
  language: "en",
  notFound: false,
  indexable: false,
} as const;

const contentOf = (routePage: RoutePage): PageContent => Option.getOrThrow(routePage.content as Option.Option<PageContent>);
const hasNoContent = (routePage: RoutePage): boolean => Option.isNone(routePage.content as Option.Option<PageContent>);

const countingLists = () => {
  let entryReads = 0;
  const countedList = <Entry>(entry: Entry) => {
    const list = [entry];
    Object.defineProperty(list, 0, {
      enumerable: true,
      get: () => {
        entryReads++;
      },
    });
    return list;
  };
  return { countedList, entryReads: () => entryReads };
};

it("a recognized home leaf preserves its content reference and derives the home Page address", () => {
  const employment = [sampleEmployment];
  const portfolio: ReadonlyArray<typeof sampleEmployment> = [];
  const page = { type: "overview", employment, portfolio } as const;
  const facts = routePageFacts([root, { ...homeLeaf, loaderData: page }]);

  assert.deepStrictEqual(facts.state, { ...unavailable, indexable: true });
  const routePage = Option.getOrThrow(facts.page);
  assert.strictEqual(routePage.type, "overview");
  if (routePage.type !== "overview") throw new Error("Recognized home route must carry an overview page");
  assert.deepStrictEqual(routePage.address, staticPageAddress("/"));
  const content = Option.getOrThrow(routePage.content);
  assert.strictEqual(content, page);
  assert.strictEqual(content.employment, employment);
  assert.strictEqual(content.portfolio, portfolio);
});

it("only a successful chain with a recognizable Page leaf authorizes indexing", () => {
  const contactLeaf = { routeId: "/contact", fullPath: "/contact", params: {}, loaderData: { type: "contact" }, status: "success" } as const;
  const cases: ReadonlyArray<{ readonly matches: MatchChain; readonly expected: RouteMatchState }> = [
    { matches: [], expected: unavailable },
    { matches: [root], expected: unavailable },
    {
      matches: [{ ...root, loaderData: { language: "en", type: "contact" } }],
      expected: unavailable,
    },
    { matches: [root, { routeId: "/contact", fullPath: "/contact", status: "success" }, contactLeaf], expected: { ...unavailable, indexable: true } },
    { matches: [root, { ...contactLeaf, status: "pending" }], expected: unavailable },
    { matches: [root, { ...contactLeaf, status: "error" }], expected: unavailable },
    {
      matches: [root, { ...contactLeaf, status: "notFound" }],
      expected: { ...unavailable, notFound: true },
    },
    {
      matches: [root, { ...contactLeaf, _notFound: true }],
      expected: { ...unavailable, notFound: true },
    },
  ];

  for (const { matches, expected } of cases) assert.deepStrictEqual(routePageFacts(matches).state, expected);
});

it("Static page indexing checks list shapes without reading their entries", () => {
  const { countedList, entryReads } = countingLists();
  const employment = countedList(sampleEmployment);
  const portfolio = countedList(sampleEmployment);
  const educationList = countedList(sampleEducation[0]);
  const matches = (routeId: string, loaderData: unknown): MatchChain => [root, { routeId, fullPath: routeId, loaderData, params: {}, status: "success" }];

  assert.strictEqual(routePageFacts(matches("/{-$slug}", { type: "overview", employment, portfolio })).state.indexable, true);
  assert.strictEqual(routePageFacts(matches("/education", { type: "education", educationList })).state.indexable, true);
  assert.strictEqual(routePageFacts(matches("/{-$slug}", { type: "overview", employment: {}, portfolio })).state.indexable, false);
  assert.strictEqual(routePageFacts(matches("/{-$slug}", { type: "overview", employment, portfolio: null })).state.indexable, false);
  assert.strictEqual(routePageFacts(matches("/education", { type: "education", educationList: null })).state.indexable, false);
  assert.strictEqual(entryReads(), 0);
});

it("Experience indexing requires valid, matching slug identities", () => {
  const experience = (slug: unknown) => ({ type: "experience", experience: { ...sampleEmployment, slug } });
  const match = (loadedSlug: unknown, requestedSlug: unknown) =>
    [
      root,
      {
        routeId: "/{-$slug}",
        fullPath: "/{-$slug}",
        loaderData: experience(loadedSlug),
        params: requestedSlug === undefined ? undefined : { slug: requestedSlug },
        status: "success",
      },
    ] as const;

  assert.deepStrictEqual(routePageFacts(match("sample-role", "sample-role")).state, { ...unavailable, indexable: true });
  assert.deepStrictEqual(routePageFacts(match(" sample-role ", "sample-role")).state, { ...unavailable, indexable: true });
  for (const matches of [
    match("sample-role", "other-role"),
    match("sample-role", undefined),
    match("sample-role", 42),
    match(" sample-role ", " sample-role "),
    match("\uD800", "\uD800"),
    match("api/rpc/data", "api/rpc/data"),
    match("./api/rpc/data", "./api/rpc/data"),
    match("api", "api"),
    match("images", "images"),
    match("UPPERCASE", "UPPERCASE"),
    match("sample role", "sample role"),
    match("sample_role", "sample_role"),
    match("", ""),
  ]) {
    assert.deepStrictEqual(routePageFacts(matches).state, unavailable);
  }
});

it("route state uses only a supported root language and otherwise falls back to English", () => {
  const contact = { ...homeLeaf, routeId: "/contact", fullPath: "/contact", loaderData: { type: "contact" } } as const;

  assert.strictEqual(routePageFacts([{ ...root, loaderData: { language: "pl" } }, contact]).state.language, "pl");
  assert.strictEqual(routePageFacts([{ ...root, loaderData: { language: "de" } }, contact]).state.language, "en");
});

it("an education leaf preserves list references without reading entries", () => {
  const educationList = [sampleEducation[0]];
  const page = { type: "education", educationList } as const;
  const facts = routePageFacts([root, { ...homeLeaf, routeId: "/education", fullPath: "/education", loaderData: page }]);

  const routePage = Option.getOrThrow(facts.page);
  assert.strictEqual(routePage.type, "education");
  if (routePage.type !== "education") throw new Error("Recognized education route must carry an education page");
  const content = Option.getOrThrow(routePage.content);
  assert.strictEqual(content, page);
  assert.strictEqual(content.educationList, educationList);
  assert.deepStrictEqual(routePage.address, staticPageAddress("/education"));
});

it("the Page content contract decodes preserving list and object references without reading entries", () => {
  const { countedList, entryReads } = countingLists();
  const employment = countedList(sampleEmployment);
  const portfolio = countedList(sampleEmployment);
  const educationList = countedList(sampleEducation[0]);
  const overview = { type: "overview", employment, portfolio } as const;
  const education = { type: "education", educationList } as const;
  const experience = { type: "experience", experience: sampleEmployment } as const;
  const decode = Schema.decodeUnknownOption(PageContent);

  for (const content of [overview, education, experience]) {
    assert.strictEqual(Option.getOrThrow(decode(content)), content);
  }
  assert.strictEqual(entryReads(), 0);
});

it("each recognized route family derives its Page address through its page-family constructor", () => {
  const contact = { type: "contact" } as const;
  const contactPage = Option.getOrThrow(
    routePageFacts([root, { routeId: "/contact", fullPath: "/contact", params: {}, loaderData: contact, status: "success" }]).page
  );
  assert.strictEqual(contactPage.type, "contact");
  assert.deepStrictEqual(contactPage.address, staticPageAddress("/contact"));
  assert.strictEqual(contentOf(contactPage), contact);

  const experience = { type: "experience", experience: sampleEmployment } as const;
  const experiencePage = Option.getOrThrow(
    routePageFacts([
      root,
      {
        routeId: "/{-$slug}",
        fullPath: "/{-$slug}",
        params: { slug: sampleEmployment.slug },
        loaderData: experience,
        status: "success",
      },
    ]).page
  );
  assert.strictEqual(experiencePage.type, "experience");
  assert.deepStrictEqual(experiencePage.address, experiencePageAddress(sampleEmployment.slug));
  assert.strictEqual(contentOf(experiencePage), experience);
});

it("a recognized route family keeps its Page address when content is missing or malformed", () => {
  const cases: ReadonlyArray<{
    readonly matches: MatchChain;
    readonly type: "overview" | "education" | "contact" | "experience";
    readonly address: PageAddress;
  }> = [
    {
      matches: [root, { ...homeLeaf, loaderData: null }],
      type: "overview",
      address: staticPageAddress("/"),
    },
    {
      matches: [root, { ...homeLeaf, loaderData: { type: "overview", employment: null, portfolio: [] } }],
      type: "overview",
      address: staticPageAddress("/"),
    },
    {
      matches: [root, { routeId: "/education", fullPath: "/education", params: {}, loaderData: { type: "education", educationList: null }, status: "success" }],
      type: "education",
      address: staticPageAddress("/education"),
    },
    {
      matches: [root, { routeId: "/contact", fullPath: "/contact", params: {}, status: "success" }],
      type: "contact",
      address: staticPageAddress("/contact"),
    },
    {
      matches: [root, { routeId: "/{-$slug}", fullPath: "/{-$slug}", params: { slug: sampleEmployment.slug }, loaderData: null, status: "success" }],
      type: "experience",
      address: experiencePageAddress(sampleEmployment.slug),
    },
    {
      matches: [
        root,
        {
          routeId: "/{-$slug}",
          fullPath: "/{-$slug}",
          params: { slug: sampleEmployment.slug },
          loaderData: { type: "experience", experience: { ...sampleEmployment, slug: "stale-role" } },
          status: "success",
        },
      ],
      type: "experience",
      address: experiencePageAddress(sampleEmployment.slug),
    },
    {
      matches: [
        root,
        {
          routeId: "/{-$slug}",
          fullPath: "/{-$slug}",
          params: { slug: "role (senior) & more" },
          loaderData: { type: "experience" },
          status: "success",
        },
      ],
      type: "experience",
      address: experiencePageAddress("role (senior) & more"),
    },
  ];

  for (const { matches, type, address } of cases) {
    const facts = routePageFacts(matches);
    const routePage = Option.getOrThrow(facts.page);

    assert.isFalse(facts.state.indexable);
    assert.strictEqual(routePage.type, type);
    assert.strictEqual(routePage.address.canonical, address.canonical);
    assert.strictEqual(routePage.address.path, address.path);
    assert.isTrue(hasNoContent(routePage));
  }
});

it("malformed or conflicting route identity fails closed instead of inventing a Page address", () => {
  const contact = { type: "contact" } as const;
  const cases: ReadonlyArray<MatchChain> = [
    [root, { params: {}, loaderData: contact, status: "success" }],
    [root, { routeId: 42, fullPath: "/contact", params: {}, loaderData: contact, status: "success" }],
    [root, { routeId: "/education", fullPath: "/contact", params: {}, loaderData: contact, status: "success" }],
    [root, { routeId: "/{-$slug}", fullPath: "/{-$slug}", params: 42, loaderData: contact, status: "success" }],
    [root, { routeId: "/{-$slug}", fullPath: "/{-$slug}", params: { slug: 42 }, loaderData: contact, status: "success" }],
    [{ ...root, routeId: "/contact", fullPath: "/contact", loaderData: { language: "en", type: "contact" } }],
  ];

  for (const matches of cases) assert.isTrue(Option.isNone(routePageFacts(matches).page));
});

it("route facts keep state, address presence, and content presence distinct", () => {
  const contact = { type: "contact" } as const;
  const leaf = { routeId: "/contact", fullPath: "/contact", params: {}, loaderData: contact, status: "success" } as const;

  const notFoundFacts = routePageFacts([root, { ...leaf, status: "notFound" }]);
  assert.deepStrictEqual(notFoundFacts.state, { ...unavailable, notFound: true });
  const notFoundPage = Option.getOrThrow(notFoundFacts.page);
  assert.strictEqual(contentOf(notFoundPage), contact);

  const pendingFacts = routePageFacts([root, { ...leaf, status: "pending" }]);
  assert.deepStrictEqual(pendingFacts.state, unavailable);
  const pendingPage = Option.getOrThrow(pendingFacts.page);
  assert.strictEqual(contentOf(pendingPage), contact);

  const missingContentFacts = routePageFacts([root, { ...leaf, loaderData: undefined }]);
  assert.deepStrictEqual(missingContentFacts.state, unavailable);
  const missingContentPage = Option.getOrThrow(missingContentFacts.page);
  assert.deepStrictEqual(missingContentPage.address, staticPageAddress("/contact"));
  assert.isTrue(hasNoContent(missingContentPage));

  const unrecognizedFacts = routePageFacts([root, { routeId: "/unknown", fullPath: "/unknown", params: {}, loaderData: contact, status: "success" }]);
  assert.deepStrictEqual(unrecognizedFacts.state, { ...unavailable, indexable: true });
  assert.isTrue(Option.isNone(unrecognizedFacts.page));
});
