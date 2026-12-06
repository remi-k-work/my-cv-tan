import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { unavailableData } from "@/testing/data";
import { TwinDocuments } from "../twin-documents";

const testLayer = Layer.effect(TwinDocuments, TwinDocuments.make).pipe(Layer.provide(Layer.succeed(Data, unavailableData)));

it.effect("static and experience Twins recover required-data failures as 503 responses", () =>
  Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const responses = [yield* twins.home, yield* twins.education, yield* twins.experience(new Request("https://www.remiforge.dev/sample-role.md?lang=en"))];

    for (const response of responses) {
      assert.strictEqual(response.status, 503);
      assert.include(yield* Effect.promise(() => response.text()), "temporarily unavailable");
    }
  }).pipe(Effect.provide(testLayer))
);
