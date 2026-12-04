import { assert, describe, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { requireData } from "../required";

describe("requireData", () => {
  it.effect("returns present data and identifies an unavailable dataset", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* requireData(Effect.succeedSome("ready"), "page titles"), "ready");

      const error = yield* Effect.flip(requireData(Effect.succeedNone, "page titles"));
      assert.strictEqual(error._tag, "RequiredDataError");
      assert.strictEqual(error.dataset, "page titles");
      assert.strictEqual(error.message, "Required data is unavailable: page titles");
    })
  );

  it.effect("requireData does not hide an upstream failure", () =>
    Effect.gen(function* () {
      const upstreamFailure: Effect.Effect<Option.Option<string>, "upstream"> = Effect.fail("upstream");
      const error = yield* Effect.flip(requireData(upstreamFailure, "education list"));
      assert.strictEqual(error, "upstream");
    })
  );
});
