import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Datasets } from "@/features/data/services/datasets";
import { RequiredDataError } from "@/features/data/domain/required";
import { LLMS_TXT_INDEX } from "@/domain/discovery";
import { CACHEABLE_HEADERS } from "@/lib/http-response";
import { buildLlmsTxt } from "@/features/discovery/domain/llms";
import { NOINDEX_FOLLOW } from "@/domain/http";
import { sampleEmployment } from "@/testing/fixtures";
import { Discovery } from "../llms";
import { DEFAULT_LANGUAGE } from "@/domain/constants";

// types
import type { PreferredLanguage } from "@/domain/models";

const failed = (dataset: string) => Effect.fail(new RequiredDataError({ dataset, message: `test outage: ${dataset}` }));

const unavailableDatasets = {
  experienceList: () => failed("experience list"),
  educationList: () => failed("education list"),
};

const availableDatasets = (reads: Array<PreferredLanguage>) => ({
  experienceList: (language: PreferredLanguage) =>
    Effect.sync(() => {
      reads.push(language);
      return [sampleEmployment];
    }),
  educationList: () => Effect.succeed([]),
});

const testLayer = (datasets: Datasets["Service"]) => Discovery.layer.pipe(Layer.provide(Layer.succeed(Datasets, datasets)));

it.effect("the Discovery AI index re-reads English source content into fresh cacheable responses", () => {
  const reads: Array<PreferredLanguage> = [];

  return Effect.gen(function* () {
    const discovery = yield* Discovery;
    const first = yield* discovery.document;
    const second = yield* discovery.document;

    assert.notStrictEqual(first, second);
    assert.deepStrictEqual(reads, [DEFAULT_LANGUAGE, DEFAULT_LANGUAGE]);

    for (const response of [first, second]) {
      assert.strictEqual(response.status, 200);
      assert.strictEqual(response.headers.get("Content-Type"), "text/plain; charset=utf-8");
      assert.strictEqual(response.headers.get("Content-Language"), DEFAULT_LANGUAGE);
      assert.strictEqual(response.headers.get("Content-Location"), LLMS_TXT_INDEX.url);
      assert.strictEqual(response.headers.get("Cache-Control"), CACHEABLE_HEADERS["Cache-Control"]);
      assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
      assert.isNull(response.headers.get("Vary"));
      assert.strictEqual(yield* Effect.promise(() => response.text()), buildLlmsTxt([sampleEmployment]));
    }
  }).pipe(Effect.provide(testLayer(availableDatasets(reads))));
});

it.effect("the Discovery index recovers required-data failures as fresh non-cacheable 503 responses", () =>
  Effect.gen(function* () {
    const discovery = yield* Discovery;
    const first = yield* discovery.document;
    const second = yield* discovery.document;
    assert.notStrictEqual(first, second);

    for (const response of [first, second]) {
      assert.strictEqual(response.status, 503);
      assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
      assert.strictEqual(response.headers.get("Content-Location"), LLMS_TXT_INDEX.url);
      assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
      assert.strictEqual(response.headers.get("Retry-After"), "300");
      assert.include(yield* Effect.promise(() => response.text()), "temporarily unavailable");
    }
  }).pipe(Effect.provide(testLayer(unavailableDatasets)))
);
