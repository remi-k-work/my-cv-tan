import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";
import { ROBOTS_TXT } from "@/features/discovery/domain/crawl-policy";
import { unavailableData } from "@/testing/data";
import { DiscoveryDocuments } from "../discovery-documents";
import { DiscoveryCatalog } from "../discovery-catalog";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";

const discoveryLayer = (data: Data["Service"]) =>
  DiscoveryDocuments.layer.pipe(
    Layer.provideMerge(DiscoveryCatalog.layer),
    Layer.provide(MachineDocumentCache.layer),
    Layer.provide(Layer.succeed(Data, data))
  );

const unavailableExperienceData = (onRead: () => void): Data["Service"] => ({
  ...unavailableData,
  experienceList: () =>
    Effect.sync(() => {
      onRead();
      return Option.none();
    }),
});

it.effect("sitemap.xml and llms.txt retry failed builds and recover independent 503 responses", () => {
  let reads = 0;
  const data = unavailableExperienceData(() => {
    reads++;
  });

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

it.effect("robots.txt serves its fixed policy without reading required portfolio data", () => {
  let reads = 0;
  const data = unavailableExperienceData(() => {
    reads++;
  });

  return Effect.gen(function* () {
    const service = yield* DiscoveryDocuments;
    const response = yield* service.robots(new Request("https://www.remiforge.dev/robots.txt"));

    assert.strictEqual(response.status, 200);
    assert.strictEqual(yield* Effect.promise(() => response.text()), ROBOTS_TXT);
    assert.strictEqual(reads, 0);
  }).pipe(Effect.provide(discoveryLayer(data)));
});
