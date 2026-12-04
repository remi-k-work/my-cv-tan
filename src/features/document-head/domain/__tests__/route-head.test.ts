import { assert, it } from "@effect/vitest";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { notFoundHead, rootHead, routeHead, unavailableHead } from "../route-head";
import { headLanguage, headRobots } from "../helpers";
import type { PageHead } from "../models";
import { BRANDED_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, UNAVAILABLE_COPY } from "@/domain/site";

await initializeTranslations();

const pageHeadFromInput = (title: string, language: "en" | "pl"): PageHead => ({
  meta: [
    { title: `Remi Forge ● ${title}` },
    { name: "robots", content: INDEXABLE_ROBOTS },
    { property: "og:locale", content: language === "pl" ? "pl_PL" : "en_US" },
  ],
  links: [{ rel: "canonical", href: "https://www.remiforge.dev/" }],
  scripts: [],
});

it("rootHead defaults to noindex, handles not-found markers, and returns fresh arrays per call", () => {
  const siteHead = rootHead([], testLocalizer("en"));
  assert.deepStrictEqual(siteHead.scripts, []);
  assert.include(JSON.stringify(siteHead.meta), `"content":"${NOINDEX_FOLLOW}"`);
  assert.include(JSON.stringify(siteHead.meta), SITE_DESCRIPTION);
  assert.isFalse(siteHead.links.some(({ rel, type }) => rel === "alternate" && type === "text/plain"));

  for (const marker of [{ status: "notFound" }, { _notFound: true }] as const) {
    const fallback = rootHead([{ loaderData: { language: "pl" }, status: "success" }, marker], testLocalizer("pl"));
    const rendered = JSON.stringify(fallback.meta);
    assert.include(rendered, '"title":"Remi Forge ● Nie znaleziono"');
    assert.include(rendered, NOINDEX_FOLLOW);
    assert.notInclude(JSON.stringify(fallback.links), '"rel":"canonical"');
  }

  const matches = [{ loaderData: { language: "en" }, status: "success" }] as const;
  const first = rootHead(matches, testLocalizer("en"));
  const second = rootHead(matches, testLocalizer("en"));
  assert.notStrictEqual(first.meta, second.meta);
  assert.notStrictEqual(first.links, second.links);
});

it("routeHead fails closed on unresolved/error chains, delegates 404s to root, and matches headRobots", () => {
  const failingChains = [
    { loaderData: undefined, matches: [] as const, matchStatus: "success" as const, pagePath: "/contact", language: "en" as const },
    {
      loaderData: null,
      matches: [{ loaderData: { language: "pl" }, status: "success" }] as const,
      matchStatus: "success" as const,
      pagePath: "/missing",
      language: "pl" as const,
    },
    {
      loaderData: { stale: "data" },
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }] as const,
      matchStatus: "pending" as const,
      pagePath: "/contact",
      language: "pl" as const,
    },
  ];

  for (const { loaderData, matches, matchStatus, pagePath, language } of failingChains) {
    let builderCalled = false;
    const head = routeHead(
      {
        loaderData,
        matches,
        matchStatus,
        pagePath,
        build: () => {
          builderCalled = true;
          return pageHeadFromInput("Stale", language);
        },
      },
      testLocalizer(language)
    );
    assert.isFalse(builderCalled);
    assert.include(JSON.stringify(head.meta), NOINDEX_FOLLOW);
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: `https://www.remiforge.dev${pagePath}` }]);
    assert.deepStrictEqual(head.scripts, []);
  }

  const notFound = routeHead(
    {
      loaderData: { stale: "data" },
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "notFound" }],
      matchStatus: "notFound",
      pagePath: "/missing",
      build: () => pageHeadFromInput("Stale", "pl"),
    },
    testLocalizer("pl")
  );
  assert.deepStrictEqual(notFound, { meta: [], links: [], scripts: [] });

  const scenarios = [
    {
      matchStatus: "success",
      matches: [
        { loaderData: { language: "pl" }, status: "success" },
        { loaderData: { title: "Ok" }, status: "success" },
      ],
    },
    {
      matchStatus: "error",
      matches: [
        { loaderData: { language: "pl" }, status: "success" },
        { loaderData: { title: "Stale" }, status: "error" },
      ],
    },
  ] as const;

  for (const { matches, matchStatus } of scenarios) {
    const head = routeHead(
      { loaderData: { title: "Ok" }, matches, matchStatus, pagePath: "/contact", build: (data) => pageHeadFromInput(data.title, "pl") },
      testLocalizer("pl")
    );
    const robots = head.meta.find((tag) => "name" in tag && tag.name === "robots");
    assert.strictEqual(robots !== undefined && "content" in robots ? robots.content : undefined, headRobots(matches));
  }
});

it("headLanguage resolves the root loader locale and falls back safely", () => {
  assert.strictEqual(headLanguage([{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }]), "pl");
  assert.strictEqual(headLanguage([{ loaderData: { language: "de" } }]), "en");
  assert.strictEqual(headLanguage([]), "en");
});

it("the two error heads are localized and publish no structured data", () => {
  for (const language of ["en", "pl"] as const) {
    const localize = testTranslate(language);
    for (const head of [notFoundHead(testLocalizer(language)), unavailableHead("/contact", testLocalizer(language))]) {
      assert.deepStrictEqual(head.scripts, []);
      assert.include(JSON.stringify(head.meta), `"content":"${NOINDEX_FOLLOW}"`);
    }

    const notFound = notFoundHead(testLocalizer(language));
    assert.include(JSON.stringify(notFound.meta), JSON.stringify({ title: BRANDED_TITLE(localize(NOT_FOUND_COPY.title)) }));
    assert.include(JSON.stringify(notFound.meta), JSON.stringify({ name: "description", content: localize(NOT_FOUND_COPY.description) }));

    const unavailable = unavailableHead("/contact", testLocalizer(language));
    assert.strictEqual(unavailable.links?.[0]?.href, "https://www.remiforge.dev/contact");
    assert.strictEqual(unavailable.links?.[0]?.rel, "canonical");
    assert.include(JSON.stringify(unavailable.meta), JSON.stringify({ title: BRANDED_TITLE(localize(UNAVAILABLE_COPY.title)) }));
    assert.include(JSON.stringify(unavailable.meta), JSON.stringify({ name: "description", content: localize(UNAVAILABLE_COPY.description) }));
  }

  assert.notInclude(JSON.stringify(notFoundHead(testLocalizer("pl")).meta), "Not Found");
  assert.notInclude(JSON.stringify(unavailableHead("/contact", testLocalizer("pl")).meta), "Page unavailable");
});
