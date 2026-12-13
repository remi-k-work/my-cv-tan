import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { getGTInternal } from "gt-i18n/internal";
import { beforeEach, vi } from "vite-plus/test";
import { BRANDED_TITLE, HOME_TITLE } from "@/domain/site";
import { headTitle } from "@/testing/head";
import { DocumentHead } from "../document-head";
import { routeMatchState } from "../../domain/route-matches";
import type { Translate } from "@/domain/models";

vi.mock("gt-i18n/internal", () => ({ getGTInternal: vi.fn<typeof getGTInternal>() }));

beforeEach(() => vi.mocked(getGTInternal).mockReset());

it.effect("translation failures use source copy without caching the failed lookup", () => {
  vi.mocked(getGTInternal).mockRejectedValueOnce(new Error("First dictionary failure")).mockRejectedValueOnce(new Error("Second dictionary failure"));
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = routeMatchState(matches);
    const first = yield* documentHead.root(state);
    const second = yield* documentHead.root(state);

    assert.strictEqual(headTitle(first), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(headTitle(second), BRANDED_TITLE(HOME_TITLE));
    assert.strictEqual(vi.mocked(getGTInternal).mock.calls.length, 2);
  }).pipe(Effect.provide(DocumentHead.layer));
});

it.effect("a successfully resolved localizer is reused for subsequent heads", () => {
  vi.mocked(getGTInternal).mockResolvedValue((() => "") as unknown as Translate);
  const matches = [{ loaderData: { language: "pl" }, status: "success" }] as const;

  return Effect.gen(function* () {
    const documentHead = yield* DocumentHead;
    const state = routeMatchState(matches);
    const first = yield* documentHead.root(state);
    const second = yield* documentHead.root(state);

    assert.strictEqual(second, first, "the localized projection reuses its immutable root head");
    assert.strictEqual(vi.mocked(getGTInternal).mock.calls.length, 1);
  }).pipe(Effect.provide(DocumentHead.layer));
});
