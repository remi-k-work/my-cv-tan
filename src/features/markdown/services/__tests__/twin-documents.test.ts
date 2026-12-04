import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { RequiredDataError } from "@/features/data/domain/required";
import { HOME_PATH } from "@/domain/constants";
import { TwinDocuments } from "../twin-documents";

const failed = (dataset: string) => Effect.fail(new RequiredDataError({ dataset, message: `test unavailable: ${dataset}` }));

const unavailableData: Data["Service"] = {
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedNone,
  educationList: () => Effect.succeedNone,
  sourceExperienceList: failed("experience list"),
  sourceEducationList: failed("education list"),
};

const testLayer = (data: Data["Service"]) => Layer.effect(TwinDocuments, TwinDocuments.make).pipe(Layer.provide(Layer.succeed(Data, data)));

it.effect("static and experience Twins recover required-data failures as fresh non-cacheable 503 responses", () =>
  Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const responses = [
      [yield* twins.staticPages[HOME_PATH], "https://www.remiforge.dev/index.md"],
      [yield* twins.experience(new Request("https://www.remiforge.dev/sample-role.md?lang=en")), "https://www.remiforge.dev/sample-role.md"],
    ] as const;

    for (const [response, contentLocation] of responses) {
      assert.strictEqual(response.status, 503);
      assert.strictEqual(response.headers.get("Content-Language"), "en");
      assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
      assert.strictEqual(response.headers.get("Content-Location"), contentLocation);
      assert.strictEqual(response.headers.get("X-Robots-Tag"), "noindex, follow");
      assert.strictEqual(response.headers.get("Retry-After"), "300");
      assert.include(yield* Effect.promise(() => response.text()), "temporarily unavailable");
    }
  }).pipe(Effect.provide(testLayer(unavailableData)))
);
