import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";
import { sampleEmployment } from "@/testing/fixtures";
import { unavailableData } from "@/testing/data";
import { DiscoveryDocuments } from "../discovery-documents";

const testLayer = DiscoveryDocuments.layer.pipe(Layer.provide(Layer.succeed(Data, unavailableData)));

it.effect("sitemap.xml and llms.txt recover dataset failures as independent 503 responses", () =>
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
  }).pipe(Effect.provide(testLayer))
);

it.effect("Discovery documents read the English dataset once and reuse their built bodies", () => {
  let reads = 0;
  const availableData: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: () =>
      Effect.sync(() => {
        reads++;
        return Option.some([sampleEmployment]);
      }),
    educationList: () => Effect.succeedNone,
  };

  return Effect.gen(function* () {
    const service = yield* DiscoveryDocuments;

    for (const read of [service.sitemap, service.aiIndex]) {
      const first = yield* read;
      const firstBody = yield* Effect.promise(() => first.text());
      const second = yield* read;
      const secondBody = yield* Effect.promise(() => second.text());

      assert.strictEqual(first.status, 200);
      assert.notStrictEqual(first, second, "each request gets its own Response");
      assert.strictEqual(secondBody, firstBody, "a cached body is reused");
    }

    assert.strictEqual(reads, 1, "the shared English read runs once");
  }).pipe(Effect.provide(DiscoveryDocuments.layer.pipe(Layer.provide(Layer.succeed(Data, availableData)))));
});
