import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { sampleEducation, sampleEmployment } from "@/testing/fixtures";
import { unavailableData } from "@/testing/data";
import { TwinDocuments } from "../twin-documents";

const testLayer = TwinDocuments.layer.pipe(Layer.provide(Layer.succeed(Data, unavailableData)));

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

it.effect("static and experience Twins read each English dataset once and reuse their documents", () => {
  let experienceReads = 0;
  let educationReads = 0;
  const availableData: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: () =>
      Effect.sync(() => {
        experienceReads++;
        return Option.some([sampleEmployment]);
      }),
    educationList: () =>
      Effect.sync(() => {
        educationReads++;
        return Option.some(sampleEducation);
      }),
  };
  const request = new Request("https://www.remiforge.dev/sample-role.md");

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const reads = [twins.home, twins.home, twins.education, twins.education, twins.experience(request), twins.experience(request)];

    for (const read of reads) {
      const response = yield* read;
      assert.strictEqual(response.status, 200);
      yield* Effect.promise(() => response.text());
    }

    assert.strictEqual(experienceReads, 1, "the shared experience read runs once");
    assert.strictEqual(educationReads, 1, "the shared education read runs once");
  }).pipe(Effect.provide(TwinDocuments.layer.pipe(Layer.provide(Layer.succeed(Data, availableData)))));
});
