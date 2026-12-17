import { assert, it } from "@effect/vitest";
import { routeMatchState } from "../route-matches";
import type { MatchChain } from "../route-matches";

const root = { loaderData: { language: "en" }, status: "success" } as const;
const contact = { loaderData: { type: "contact" }, params: {}, status: "success" } as const;

const unavailable = {
  language: "en",
  notFound: false,
  indexable: false,
} as const;

it("only a successful chain with a recognizable Page leaf authorizes indexing", () => {
  const cases: ReadonlyArray<{ readonly matches: MatchChain; readonly expected: ReturnType<typeof routeMatchState> }> = [
    { matches: [], expected: unavailable },
    { matches: [root], expected: unavailable },
    {
      matches: [{ loaderData: { language: "en", type: "contact" }, params: {}, status: "success" }],
      expected: unavailable,
    },
    { matches: [root, { status: "success" }, contact], expected: { ...unavailable, indexable: true } },
    { matches: [root, { ...contact, status: "pending" }], expected: unavailable },
    { matches: [root, { ...contact, status: "error" }], expected: unavailable },
    {
      matches: [root, { ...contact, status: "notFound" }],
      expected: { ...unavailable, notFound: true },
    },
    {
      matches: [root, { ...contact, _notFound: true }],
      expected: { ...unavailable, notFound: true },
    },
  ];

  for (const { matches, expected } of cases) assert.deepStrictEqual(routeMatchState(matches), expected);
});

it("Static page indexing checks list shapes without reading their entries", () => {
  let entryReads = 0;
  const countedList = () => {
    const list = [undefined];
    Object.defineProperty(list, 0, {
      enumerable: true,
      get: () => {
        entryReads++;
      },
    });
    return list;
  };
  const employment = countedList();
  const portfolio = countedList();
  const educationList = countedList();
  const matches = (loaderData: unknown): MatchChain => [root, { loaderData, params: {}, status: "success" }];

  assert.strictEqual(routeMatchState(matches({ type: "overview", employment, portfolio })).indexable, true);
  assert.strictEqual(routeMatchState(matches({ type: "education", educationList })).indexable, true);
  assert.strictEqual(routeMatchState(matches({ type: "overview", employment: {}, portfolio })).indexable, false);
  assert.strictEqual(routeMatchState(matches({ type: "overview", employment, portfolio: null })).indexable, false);
  assert.strictEqual(routeMatchState(matches({ type: "education", educationList: null })).indexable, false);
  assert.strictEqual(entryReads, 0);
});

it("Experience indexing requires valid, matching, crawlable slug identities", () => {
  const experience = (slug: unknown) => ({ type: "experience", experience: { slug } });
  const match = (loadedSlug: unknown, requestedSlug: unknown) =>
    [
      root,
      {
        loaderData: experience(loadedSlug),
        params: requestedSlug === undefined ? undefined : { slug: requestedSlug },
        status: "success",
      },
    ] as const;

  assert.deepStrictEqual(routeMatchState(match("sample-role", "sample-role")), { ...unavailable, indexable: true });
  for (const matches of [
    match("sample-role", "other-role"),
    match("sample-role", undefined),
    match("sample-role", 42),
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
    assert.deepStrictEqual(routeMatchState(matches), unavailable);
  }
});

it("route state uses only a supported root language and otherwise falls back to English", () => {
  assert.strictEqual(routeMatchState([{ ...root, loaderData: { language: "pl" } }, contact]).language, "pl");
  assert.strictEqual(routeMatchState([{ ...root, loaderData: { language: "de" } }, contact]).language, "en");
});
