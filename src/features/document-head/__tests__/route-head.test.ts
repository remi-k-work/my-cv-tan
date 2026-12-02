import { assert, it } from "@effect/vitest";
import { headLanguage, headRobots } from "../helpers";
import { routeHead } from "../route-head";
import { rootHead } from "../root-head";
import { homeHead } from "../page-head";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";
import { initializeTranslations, testLocalizer } from "@/testing/translations";

import type { PageHead } from "../models";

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

it("routeHead answers an unresolved, pending, or failed chain with its own noindex unavailable head", () => {
  const chains = [
    {
      name: "empty matches (English fallback)",
      loaderData: undefined,
      fallbackPath: "/contact",
      matchStatus: "success" as const,
      matches: [] as const,
      language: "en" as const,
      expectedTitle: '"title":"Remi Forge ● Page unavailable"',
    },
    {
      name: "absent loader data",
      loaderData: null,
      fallbackPath: "/missing",
      matchStatus: "success" as const,
      matches: [{ loaderData: { language: "pl" }, status: "success" }] as const,
      language: "pl" as const,
      expectedTitle: '"title":"Remi Forge ● Strona niedostępna"',
    },
    {
      name: "an errored match",
      loaderData: { title: "Stale page data" },
      fallbackPath: "/missing",
      matchStatus: "error" as const,
      matches: [{ loaderData: { language: "pl" }, status: "error" }] as const,
      language: "pl" as const,
      expectedTitle: '"title":"Remi Forge ● Strona niedostępna"',
    },
    {
      name: "a pending match with stale leaf",
      loaderData: { stale: "data" },
      fallbackPath: "/contact",
      matchStatus: "success" as const,
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "pending" }, { loaderData: { stale: "data" }, status: "success" }] as const,
      language: "pl" as const,
      expectedTitle: '"title":"Remi Forge ● Strona niedostępna"',
    },
  ];

  for (const { name, loaderData, fallbackPath, matchStatus, matches, language, expectedTitle } of chains) {
    let builderCalled = false;
    const head = routeHead(
      {
        loaderData,
        matches,
        matchStatus,
        fallbackPath,
        build: () => {
          builderCalled = true;
          return pageHeadFromInput("Stale page data", language);
        },
      },
      testLocalizer(language)
    );

    assert.isFalse(builderCalled, name);
    assert.include(JSON.stringify(head.meta), expectedTitle, name);
    assert.include(JSON.stringify(head.meta), NOINDEX_FOLLOW, name);
    assert.deepStrictEqual(head.links, [{ rel: "canonical", href: `https://www.remiforge.dev${fallbackPath}` }], name);
    assert.deepStrictEqual(head.scripts, [], name);
  }
});

it("routeHead suppresses a stale successful leaf and leaves not-found metadata to the root boundary", () => {
  for (const matches of [
    [{ loaderData: { language: "pl" }, status: "error", _notFound: true }],
    [{ loaderData: { language: "pl" }, status: "success" }, { loaderData: { stale: "data" }, status: "success" }, { status: "notFound" }],
  ] as const) {
    let builderCalled = false;
    const leaf = routeHead(
      {
        loaderData: { stale: "data" },
        matches,
        matchStatus: "success",
        fallbackPath: "/missing",
        build: () => {
          builderCalled = true;
          return homeHead({ experienceList: [], ...testLocalizer("en") });
        },
      },
      testLocalizer("pl")
    );
    const rootFallback = rootHead(matches, testLocalizer("pl"));

    assert.deepStrictEqual(leaf, { meta: [], links: [], scripts: [] });
    assert.isFalse(builderCalled);
    assert.include(JSON.stringify(rootFallback.meta), '"title":"Remi Forge ● Nie znaleziono"');
    assert.include(JSON.stringify(rootFallback.meta), NOINDEX_FOLLOW);
  }
});

it("routeHead delegates to the builder when loader data is present, passing the Localizer", () => {
  const build = (loaderData: { readonly title: string }, localizer: { readonly language: "en" | "pl" }) =>
    pageHeadFromInput(loaderData.title, localizer.language);
  const matches = [
    { loaderData: { language: "pl" }, status: "success" },
    { loaderData: { title: "Custom" }, status: "success" },
  ] as const;

  const head = routeHead({ loaderData: { title: "Custom" }, matches, matchStatus: "success", fallbackPath: "/contact", build }, testLocalizer("pl"));

  assert.include(JSON.stringify(head.meta), '"title":"Remi Forge ● Custom"');
  assert.include(JSON.stringify(head.meta), '"content":"pl_PL"');
});

it("routeHead and headRobots publish the same directive for every match-chain state", () => {
  const scenarios = [
    {
      matchStatus: "success",
      matches: [
        { loaderData: { language: "pl" }, status: "success" },
        { loaderData: { title: "Current" }, status: "success" },
      ],
    },
    {
      matchStatus: "pending",
      matches: [
        { loaderData: { language: "pl" }, status: "success" },
        { loaderData: { title: "Stale" }, status: "pending" },
      ],
    },
    {
      matchStatus: "error",
      matches: [
        { loaderData: { language: "pl" }, status: "success" },
        { loaderData: { title: "Stale" }, status: "error" },
      ],
    },
    {
      matchStatus: "success",
      matches: [{ loaderData: { language: "pl" }, status: "success" }, { status: "success" }],
    },
  ] as const;

  for (const { matches, matchStatus } of scenarios) {
    const head = routeHead(
      {
        loaderData: { title: "Current" },
        matches,
        matchStatus,
        fallbackPath: "/contact",
        build: (data) => pageHeadFromInput(data.title, "pl"),
      },
      testLocalizer("pl")
    );
    const robots = head.meta.find((tag) => "name" in tag && tag.name === "robots");

    assert.strictEqual(robots !== undefined && "content" in robots ? robots.content : undefined, headRobots(matches));
  }
});

it("headRobots is indexable only for a complete successful match chain", () => {
  assert.strictEqual(headRobots([{ status: "success" }, { status: "success", loaderData: {} }]), INDEXABLE_ROBOTS);

  for (const matches of [
    [],
    [{ status: "success" }, { status: "pending" }],
    [{ status: "success" }, { status: "error" }],
    [{ status: "success" }, { status: "notFound" }],
    [{ status: "success" }, { status: "success", _notFound: true }],
    [{ status: "success" }, { status: "success" }],
    [{ loaderData: { language: "pl" } }],
    [{ loaderData: { language: "pl" }, status: "success" }],
  ] as const) {
    assert.strictEqual(headRobots(matches), NOINDEX_FOLLOW);
  }
});

it("headLanguage resolves the root loader locale and falls back safely", () => {
  assert.strictEqual(headLanguage([{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }]), "pl");
  assert.strictEqual(headLanguage([{ loaderData: { language: "de" } }]), "en");
  assert.strictEqual(headLanguage([]), "en");
  for (const loaderData of [null, {}, { language: null }, "pl"]) {
    assert.strictEqual(headLanguage([{ loaderData }]), "en");
  }
});
