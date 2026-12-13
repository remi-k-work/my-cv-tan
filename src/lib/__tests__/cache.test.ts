import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { cacheSuccessful } from "../cache";

it.effect("successful values are reused and failed evaluations are retried", () =>
  Effect.gen(function* () {
    let attempts = 0;
    const cached = yield* cacheSuccessful(
      Effect.suspend(() => {
        attempts++;
        return attempts < 3 ? Effect.fail("unavailable") : Effect.succeed("ready");
      })
    );

    assert.strictEqual(yield* Effect.flip(cached), "unavailable");
    assert.strictEqual(yield* Effect.flip(cached), "unavailable");
    assert.strictEqual(yield* cached, "ready");
    assert.strictEqual(yield* cached, "ready");
    assert.strictEqual(attempts, 3);
  })
);
