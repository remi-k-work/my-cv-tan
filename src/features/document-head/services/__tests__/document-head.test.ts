import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { getGTInternal } from "gt-i18n/internal";
import { vi } from "vite-plus/test";
import { BRANDED_TITLE, HOME_TITLE } from "@/domain/site";
import { headTitle } from "@/testing/head";
import { DocumentHead } from "../document-head";

vi.mock("gt-i18n/internal", () => ({ getGTInternal: vi.fn<typeof getGTInternal>() }));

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
