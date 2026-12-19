import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { afterEach, vi } from "vite-plus/test";

const resolutionErrorFor = (dictionaryFactory: () => Record<string, unknown>) =>
  Effect.gen(function* () {
    vi.resetModules();
    vi.doMock("../../_gt/pl.json", dictionaryFactory);
    const { loadTranslationsEffect } = yield* Effect.promise(() => import("@/lib/gt-translations"));

    return yield* loadTranslationsEffect("pl").pipe(Effect.flip);
  });

afterEach(() => vi.doUnmock("../../_gt/pl.json"));

it.effect("validation failures keep the typed localizer resolution error", () =>
  Effect.gen(function* () {
    const error = yield* resolutionErrorFor(() => ({ default: { contact: 42 } }));

    assert.strictEqual(error._tag, "LocalizerResolutionError");
  })
);

it.effect("import failures keep the typed localizer resolution error", () =>
  Effect.gen(function* () {
    const error = yield* resolutionErrorFor(() => {
      throw new Error("Missing committed dictionary");
    });

    assert.strictEqual(error._tag, "LocalizerResolutionError");
  })
);
