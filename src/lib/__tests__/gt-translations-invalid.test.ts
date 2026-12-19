import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { vi } from "vite-plus/test";

it.effect("validation failures keep the typed localizer resolution error", () =>
  Effect.gen(function* () {
    vi.resetModules();
    vi.doMock("../../_gt/pl.json", () => ({ default: { contact: 42 } }));
    const { loadTranslationsEffect } = yield* Effect.promise(() => import("@/lib/gt-translations"));

    const error = yield* loadTranslationsEffect("pl").pipe(Effect.flip);

    assert.strictEqual(error._tag, "LocalizerResolutionError");
    vi.doUnmock("../../_gt/pl.json");
  })
);

it.effect("import failures keep the typed localizer resolution error", () =>
  Effect.gen(function* () {
    vi.resetModules();
    vi.doMock("../../_gt/pl.json", () => {
      throw new Error("Missing committed dictionary");
    });
    const { loadTranslationsEffect } = yield* Effect.promise(() => import("@/lib/gt-translations"));

    const error = yield* loadTranslationsEffect("pl").pipe(Effect.flip);

    assert.strictEqual(error._tag, "LocalizerResolutionError");
    vi.doUnmock("../../_gt/pl.json");
  })
);
