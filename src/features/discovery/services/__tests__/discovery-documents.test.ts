import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";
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
