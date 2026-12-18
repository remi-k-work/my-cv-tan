import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { getGTInternal } from "gt-i18n/internal";
import { beforeEach, vi } from "vite-plus/test";
import { BRANDED_TITLE, HOME_TITLE, UNAVAILABLE_COPY } from "@/domain/site";
import { canonicalHref, headTitle, metaContent } from "@/testing/head";
import { DocumentHead } from "../document-head";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import { staticPageAddress } from "@/domain/pages";
import type { Translate } from "@/domain/models";

vi.mock("gt-i18n/internal", () => ({ getGTInternal: vi.fn<typeof getGTInternal>() }));

beforeEach(() => vi.mocked(getGTInternal).mockReset());

it.effect("one match chain reuses its immutable route state", () => {
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = yield* documentHead.state(matches);

    assert.strictEqual(yield* documentHead.state(matches), state);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("deferred reads observe a resolution cached before they execute", () => {
  const matches = [{ loaderData: { language: "en" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const deferred = documentHead.state(matches);
    const resolved = yield* documentHead.state(matches);

    assert.strictEqual(yield* deferred, resolved);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("source-language heads bypass dictionary resolution", () => {
  const matches = [{ loaderData: { language: "en" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const first = yield* documentHead.root(matches);
    const second = yield* documentHead.root(matches);

    assert.strictEqual(second, first);
    assert.strictEqual(headTitle(first), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(vi.mocked(getGTInternal).mock.calls.length, 0);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("translation failures use source copy within one match chain and retry on the next", () => {
  vi.mocked(getGTInternal).mockRejectedValueOnce(new Error("First dictionary failure")).mockRejectedValueOnce(new Error("Second dictionary failure"));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const first = yield* documentHead.root(matches);
    const repeated = yield* documentHead.root(matches);
    const next = yield* documentHead.root([...matches]);

    assert.strictEqual(headTitle(first), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(repeated, first);
    assert.strictEqual(headTitle(next), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(vi.mocked(getGTInternal).mock.calls.length, 2);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("translation failures suppress indexable page metadata and response indexing together", () => {
  vi.mocked(getGTInternal).mockRejectedValueOnce(new Error("Dictionary unavailable"));
  const matches = [
    { loaderData: { language: "pl" }, status: "success" },
    { loaderData: { type: "contact" }, params: {}, status: "success" },
  ] as const;
  const address = staticPageAddress("/contact");

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = yield* documentHead.state(matches);
    const head = yield* documentHead.page({ page: { type: "contact" }, address, matches });

    assert.isFalse(state.indexable);
    assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
    assert.strictEqual(headTitle(head), BRANDED_TITLE(UNAVAILABLE_COPY.title));
    assert.strictEqual(canonicalHref(head), address.canonical);
    assert.isFalse(head.meta.some((tag) => "property" in tag || "script:ld+json" in tag));
    assert.strictEqual(yield* documentHead.state(matches), state);
    assert.strictEqual(vi.mocked(getGTInternal).mock.calls.length, 1);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("concurrent and subsequent heads share one successfully resolved localizer", () => {
  vi.mocked(getGTInternal).mockResolvedValue((() => "") as unknown as Translate);
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const [first, second] = yield* Effect.all([documentHead.root(matches), documentHead.root(matches)], { concurrency: "unbounded" });
    const third = yield* documentHead.root(matches);

    assert.strictEqual(second, first, "concurrent heads share the localized projection");
    assert.strictEqual(third, first, "the localized projection reuses its immutable root head");
    assert.strictEqual(vi.mocked(getGTInternal).mock.calls.length, 1);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("concurrent reads share one fallback resolution per match chain", () => {
  vi.mocked(getGTInternal).mockRejectedValueOnce(new Error("First dictionary failure")).mockRejectedValueOnce(new Error("Second dictionary failure"));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const [first, second] = yield* Effect.all([documentHead.state(matches), documentHead.state(matches)], { concurrency: "unbounded" });
    const next = yield* documentHead.state([...matches]);

    assert.strictEqual(second, first);
    assert.notStrictEqual(next, first, "a new match chain retries the failed localizer resolution");
    assert.isFalse(first.indexable);
    assert.isFalse(next.indexable);
    assert.strictEqual(vi.mocked(getGTInternal).mock.calls.length, 2);
  }).pipe(Effect.provide(DocumentHead.layer));
});
