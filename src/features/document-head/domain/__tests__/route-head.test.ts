import { assert, it } from "@effect/vitest";
import { headLanguage, headRobots, routeHead } from "../route-head";
import { rootHead } from "../root-head";
import { homeHead } from "../page-head";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/http";
import { translationFor } from "@/lib/gt-translations";
import { initializeTranslations } from "@/testing/translations";

import type { PageHead } from "../models";

// The error heads resolve their copy through the primed dictionary, so prime before asserting Polish
await initializeTranslations();

// The loader payload shapes headLanguage sees: a valid locale, an unsupported
// one, and a missing match entry (404 / SSR shell renders before the root loader resolves)
const rootLoaderData = [{ loaderData: { preferredLanguage: "pl" } }, { loaderData: { preferredLanguage: "de" } }] as const;

it("routeHead keeps a canonical noindex fallback when loader data is missing", () => {
  const fallback = routeHead({
    loaderData: undefined,
    matches: [],
    matchStatus: "success",
    fallbackPath: "/contact",
    build: () => homeHead({ experienceList: [], ...translationFor("en") }),
  });

  assert.deepStrictEqual(
    fallback.links?.map(({ rel, href }) => ({ rel, href })),
    [{ rel: "canonical", href: "https://www.remiforge.dev/contact" }]
  );
  assert.include(JSON.stringify(fallback.meta), NOINDEX_FOLLOW);
  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Page unavailable"');
  assert.include(JSON.stringify(fallback.meta), "This page is temporarily unavailable.");
  // The error head publishes no JSON-LD at all
  assert.deepStrictEqual(fallback.scripts, []);
});

it("routeHead treats null loader data as unavailable without invoking the page builder", () => {
  let builderCalled = false;
  const fallback = routeHead({
    loaderData: null,
    matches: [{ loaderData: { preferredLanguage: "pl" }, status: "success" }],
    matchStatus: "success",
    fallbackPath: "/missing",
    build: () => {
      builderCalled = true;
      return pageHeadFromInput("Stale page data", "pl");
    },
  });

  assert.isFalse(builderCalled);
  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Strona niedostępna"');
  assert.deepStrictEqual(fallback.links, [{ rel: "canonical", href: "https://www.remiforge.dev/missing" }]);
});

it("routeHead leaves not-found metadata to the root boundary, even with stale loader data", () => {
  let builderCalled = false;
  const build = () => {
    builderCalled = true;
    return homeHead({ experienceList: [], ...translationFor("en") });
  };

  const notFound = routeHead({
    loaderData: { title: "Stale page data" },
    matches: [{ loaderData: { preferredLanguage: "pl" }, status: "error", _notFound: true }],
    matchStatus: "error",
    fallbackPath: "/missing",
    build,
  });
  const rootFallback = rootHead([{ loaderData: { preferredLanguage: "pl" }, status: "success" }, { status: "notFound" }]);

  assert.deepStrictEqual(notFound, { meta: [], links: [], scripts: [] });
  assert.isFalse(builderCalled);
  assert.include(JSON.stringify(rootFallback.meta), '"title":"Remi Forge ● Nie znaleziono"');
  assert.include(JSON.stringify(rootFallback.meta), "Nie znaleziono żądanej strony.");
  assert.include(JSON.stringify(rootFallback.meta), NOINDEX_FOLLOW);
});

it("routeHead suppresses a stale successful leaf when another match is not found", () => {
  let builderCalled = false;
  const matches = [
    { loaderData: { preferredLanguage: "pl" }, status: "success" },
    { loaderData: { stale: "data" }, status: "success" },
    { status: "notFound" },
  ] as const;

  const head = routeHead({
    loaderData: { stale: "data" },
    matches,
    matchStatus: "success",
    fallbackPath: "/missing",
    build: () => {
      builderCalled = true;
      return pageHeadFromInput("Stale page data", "pl");
    },
  });

  assert.deepStrictEqual(head, { meta: [], links: [], scripts: [] });
  assert.isFalse(builderCalled);
  assert.include(JSON.stringify(rootHead(matches).meta), '"title":"Remi Forge ● Nie znaleziono"');
});

it("routeHead uses a noindex unavailable head instead of stale loader data after an error", () => {
  let builderCalled = false;
  const fallback = routeHead({
    loaderData: { title: "Stale page data" },
    matches: [{ loaderData: { preferredLanguage: "pl" }, status: "error" }],
    matchStatus: "error",
    fallbackPath: "/missing",
    build: () => {
      builderCalled = true;
      return pageHeadFromInput("Stale page data", "pl");
    },
  });

  assert.isFalse(builderCalled);
  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Strona niedostępna"');
  assert.include(JSON.stringify(fallback.meta), NOINDEX_FOLLOW);
  assert.deepStrictEqual(fallback.links, [{ rel: "canonical", href: "https://www.remiforge.dev/missing" }]);
});

it("routeHead ignores stale loader data while the current match is pending", () => {
  let builderCalled = false;
  const fallback = routeHead({
    loaderData: { title: "Previous route data" },
    matches: [
      { loaderData: { preferredLanguage: "pl" }, status: "success" },
      { loaderData: { title: "Previous route data" }, status: "pending" },
    ],
    matchStatus: "pending",
    fallbackPath: "/contact",
    build: () => {
      builderCalled = true;
      return pageHeadFromInput("Previous route data", "pl");
    },
  });

  assert.isFalse(builderCalled);
  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Strona niedostępna"');
  assert.include(JSON.stringify(fallback.meta), NOINDEX_FOLLOW);
  assert.deepStrictEqual(fallback.links, [{ rel: "canonical", href: "https://www.remiforge.dev/contact" }]);
  // The error head publishes no JSON-LD
  assert.deepStrictEqual(fallback.scripts, []);
});

it("routeHead suppresses a stale successful leaf while another match is pending", () => {
  let builderCalled = false;
  const matches = [
    { loaderData: { preferredLanguage: "pl" }, status: "success" },
    { status: "pending" },
    { loaderData: { stale: "data" }, status: "success" },
  ] as const;

  const head = routeHead({
    loaderData: { stale: "data" },
    matches,
    matchStatus: "success",
    fallbackPath: "/contact",
    build: () => {
      builderCalled = true;
      return pageHeadFromInput("Stale page data", "pl");
    },
  });

  assert.isFalse(builderCalled);
  assert.include(JSON.stringify(head.meta), '"title":"Remi Forge ● Strona niedostępna"');
  assert.include(JSON.stringify(head.meta), NOINDEX_FOLLOW);
  assert.deepStrictEqual(head.links, [{ rel: "canonical", href: "https://www.remiforge.dev/contact" }]);
});

it("routeHead delegates to the builder when loader data is present, resolving language from matches", () => {
  const build = (loaderData: { readonly title: string }, translation: { readonly preferredLanguage: "en" | "pl" }) =>
    pageHeadFromInput(loaderData.title, translation.preferredLanguage);
  const matches = [
    { loaderData: { preferredLanguage: "pl" }, status: "success" },
    { loaderData: { title: "Custom" }, status: "success" },
  ] as const;

  const head = routeHead({ loaderData: { title: "Custom" }, matches, matchStatus: "success", fallbackPath: "/contact", build });

  // The builder received the loader data and the resolved language
  assert.include(JSON.stringify(head.meta), '"title":"Remi Forge ● Custom"');
  assert.include(JSON.stringify(head.meta), '"content":"pl_PL"');
});

// Minimal inline pageHead substitute for the routeHead delegation test — keeps the test
// self-contained without importing the full page-head module.
const pageHeadFromInput = (title: string, preferredLanguage: "en" | "pl"): PageHead => ({
  meta: [
    { title: `Remi Forge ● ${title}` },
    { name: "robots", content: INDEXABLE_ROBOTS },
    { property: "og:locale", content: preferredLanguage === "pl" ? "pl_PL" : "en_US" },
  ],
  links: [{ rel: "canonical", href: "https://www.remiforge.dev/" }],
  scripts: [],
});

it("routeHead and headRobots publish the same directive for every match-chain state", () => {
  const scenarios = [
    {
      matchStatus: "success",
      matches: [
        { loaderData: { preferredLanguage: "pl" }, status: "success" },
        { loaderData: { title: "Current" }, status: "success" },
      ],
    },
    {
      matchStatus: "pending",
      matches: [
        { loaderData: { preferredLanguage: "pl" }, status: "success" },
        { loaderData: { title: "Stale" }, status: "pending" },
      ],
    },
    {
      matchStatus: "error",
      matches: [
        { loaderData: { preferredLanguage: "pl" }, status: "success" },
        { loaderData: { title: "Stale" }, status: "error" },
      ],
    },
    {
      matchStatus: "success",
      matches: [{ loaderData: { preferredLanguage: "pl" }, status: "success" }, { status: "success" }],
    },
  ] as const;

  for (const { matches, matchStatus } of scenarios) {
    const head = routeHead({
      loaderData: { title: "Current" },
      matches,
      matchStatus,
      fallbackPath: "/contact",
      build: (data) => pageHeadFromInput(data.title, "pl"),
    });
    const robots = head.meta.find((tag) => "name" in tag && tag.name === "robots");

    assert.strictEqual(robots !== undefined && "content" in robots ? robots.content : undefined, headRobots(matches));
  }
});

it("headRobots is indexable only for a complete successful match chain", () => {
  assert.strictEqual(headRobots([{ status: "success" }, { status: "success", loaderData: {} }]), INDEXABLE_ROBOTS);

  // Empty, unresolved, failed and not-found chains keep the root head's fail-closed directive
  for (const matches of [
    [],
    [{ status: "success" }, { status: "pending" }],
    [{ status: "success" }, { status: "error" }],
    [{ status: "success" }, { status: "notFound" }],
    [{ status: "success" }, { status: "success", _notFound: true }],
    [{ status: "success" }, { status: "success" }],
    [{ loaderData: { preferredLanguage: "pl" } }],
    [{ loaderData: { preferredLanguage: "pl" }, status: "success" }],
  ] as const) {
    assert.strictEqual(headRobots(matches), NOINDEX_FOLLOW);
  }
});

it("headLanguage resolves the root loader locale and falls back safely", () => {
  assert.strictEqual(headLanguage(rootLoaderData), "pl");
  // An unsupported locale and a missing match entry (404 / SSR shell renders before the root loader
  // resolves) are two different causes with one answer: the site default
  assert.strictEqual(headLanguage([{ loaderData: { preferredLanguage: "de" } }]), "en");
  assert.strictEqual(headLanguage([]), "en");
  // Every malformed payload degrades to the default language instead of throwing inside head()
  for (const loaderData of [null, {}, { preferredLanguage: null }, "pl"]) {
    assert.strictEqual(headLanguage([{ loaderData }]), "en");
  }
});
