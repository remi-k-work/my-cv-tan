import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";
import { sampleEmployment } from "@/testing/fixtures";
import { unavailableData } from "@/testing/data";
import { DiscoveryDocuments } from "../discovery-documents";

const availableData = (reads: { count: number }): Data["Service"] => ({
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: (language) => {
    assert.strictEqual(language, SOURCE_LANGUAGE);
    return Effect.sync(() => {
      reads.count += 1;
      return Option.some([sampleEmployment]);
    });
  },
  educationList: () => Effect.die("discovery documents must not read education"),
});

const testLayer = (data: Data["Service"]) => DiscoveryDocuments.layer.pipe(Layer.provide(Layer.succeed(Data, data)));

it.effect("robots.txt publishes fresh responses without loading portfolio data", () => {
  const reads = { count: 0 };

  return Effect.gen(function* () {
    const documents = yield* DiscoveryDocuments;
    const first = yield* documents.robots;
    const second = yield* documents.robots;

    assert.notStrictEqual(first, second);
    assert.strictEqual(reads.count, 0);
  }).pipe(Effect.provide(testLayer(availableData(reads))));
});

it.effect("sitemap.xml and llms.txt re-read English source content for every fresh response", () => {
  const reads = { count: 0 };

  return Effect.gen(function* () {
    const service = yield* DiscoveryDocuments;
    for (const document of [service.sitemap, service.aiIndex]) {
      const first = yield* document;
      const second = yield* document;

      assert.notStrictEqual(first, second);
      assert.strictEqual(reads.count, 2);
      reads.count = 0;
    }
  }).pipe(Effect.provide(testLayer(availableData(reads))));
});

it.effect("sitemap.xml and llms.txt recover dataset failures as fresh 503 responses", () =>
  Effect.gen(function* () {
    const service = yield* DiscoveryDocuments;
    const documents = [
      { read: service.sitemap, fallback: SITEMAP_UNAVAILABLE_XML },
      { read: service.aiIndex, fallback: AI_INDEX_UNAVAILABLE_BODY },
    ] as const;

    for (const document of documents) {
      const first = yield* document.read;
      const second = yield* document.read;

      assert.notStrictEqual(first, second);
      for (const response of [first, second]) {
        assert.strictEqual(response.status, 503);
        assert.strictEqual(yield* Effect.promise(() => response.text()), document.fallback);
      }
    }
  }).pipe(Effect.provide(testLayer(unavailableData)))
);
