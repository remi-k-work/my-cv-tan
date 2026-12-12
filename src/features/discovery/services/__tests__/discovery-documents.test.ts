import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { SourceData } from "@/features/data/services/source-data";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";
import { sampleEmployment } from "@/testing/fixtures";
import { unavailableData } from "@/testing/data";
import { DiscoveryDocuments } from "../discovery-documents";

const discoveryLayer = (data: Data["Service"]) =>
  DiscoveryDocuments.layer.pipe(Layer.provide(SourceData.layer), Layer.provide(Layer.merge(Layer.succeed(Data, data), MachineDocumentCache.layer)));

it.effect("sitemap.xml and llms.txt retry failed builds and recover independent 503 responses", () => {
  let reads = 0;
  const data: Data["Service"] = {
    ...unavailableData,
    experienceList: () =>
      Effect.sync(() => {
        reads++;
        return Option.none();
      }),
  };

  return Effect.gen(function* () {
    const service = yield* DiscoveryDocuments;
    const documents = [
      { read: service.sitemap, fallback: SITEMAP_UNAVAILABLE_XML },
      { read: service.aiIndex, fallback: AI_INDEX_UNAVAILABLE_BODY },
    ] as const;

    for (const document of documents) {
      const first = yield* document.read(new Request("https://www.remiforge.dev/discovery"));
      const second = yield* document.read(new Request("https://www.remiforge.dev/discovery"));

      assert.notStrictEqual(first, second);
      for (const response of [first, second]) {
        assert.strictEqual(response.status, 503);
        assert.strictEqual(yield* Effect.promise(() => response.text()), document.fallback);
      }
    }

    assert.strictEqual(reads, 4, "a failed body is not cached");
  }).pipe(Effect.provide(discoveryLayer(data)));
});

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
    const request = new Request("https://www.remiforge.dev/discovery");
    const robots = yield* service.robots(request);

    assert.strictEqual(robots.status, 200);
    assert.strictEqual(reads, 0, "robots.txt has no dataset dependency");

    for (const read of [service.robots, service.sitemap, service.aiIndex]) {
      const first = yield* read(request);
      const firstBody = yield* Effect.promise(() => first.text());
      const second = yield* read(request);
      const secondBody = yield* Effect.promise(() => second.text());

      assert.strictEqual(first.status, 200);
      assert.notStrictEqual(first, second, "each request gets its own Response");
      assert.strictEqual(secondBody, firstBody, "a cached body is reused");
      assert.match(first.headers.get("ETag") ?? "", /^"[a-f0-9]{64}"$/);
      assert.strictEqual(second.headers.get("ETag"), first.headers.get("ETag"), "the cached body carries one strong ETag");
    }

    assert.strictEqual(reads, 1, "the shared English read runs once");
  }).pipe(Effect.provide(discoveryLayer(availableData)));
});
