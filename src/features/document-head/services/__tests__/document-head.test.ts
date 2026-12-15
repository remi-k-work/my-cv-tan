import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { getGTInternal } from "gt-i18n/internal";
import { beforeEach, vi } from "vite-plus/test";
import { BRANDED_TITLE, HOME_TITLE } from "@/domain/site";
import { headTitle } from "@/testing/head";
import { DocumentHead } from "../document-head";
import type { Translate } from "@/domain/models";

vi.mock("gt-i18n/internal", () => ({ getGTInternal: vi.fn<typeof getGTInternal>() }));

beforeEach(() => vi.mocked(getGTInternal).mockReset());

it.effect("one match chain reuses its immutable route state", () => {
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = documentHead.state(matches);

    assert.strictEqual(documentHead.state(matches), state);
    assert.strictEqual(documentHead.state([{ loaderData: { language: "pl" } }, { loaderData: { language: "de" } }]).language, "pl");
    assert.strictEqual(documentHead.state([{ loaderData: { language: "de" } }]).language, "en");
    assert.strictEqual(documentHead.state([]).language, "en");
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

it.effect("translation failures use source copy without caching the failed lookup", () => {
  vi.mocked(getGTInternal).mockRejectedValueOnce(new Error("First dictionary failure")).mockRejectedValueOnce(new Error("Second dictionary failure"));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const first = yield* documentHead.root(matches);
    const second = yield* documentHead.root(matches);

    assert.strictEqual(headTitle(first), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(headTitle(second), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(vi.mocked(getGTInternal).mock.calls.length, 2);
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
