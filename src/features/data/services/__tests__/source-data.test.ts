import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { TwinDocuments } from "@/features/twins/services/twin-documents";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { sampleEducation, sampleEmployment } from "@/testing/fixtures";
import { SourceData } from "../source-data";

it.effect("Machine document families share each required English dataset read and the Discovery catalog", () => {
  let experienceReads = 0;
  let educationReads = 0;
  let catalogImageReads = 0;
  const experience = {
    ...sampleEmployment,
    get imageName() {
      catalogImageReads++;
      return sampleEmployment.imageName;
    },
  };
  const data: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: (language) =>
      Effect.sync(() => {
        assert.strictEqual(language, "en");
        experienceReads++;
        return Option.some([experience]);
      }),
    educationList: (language) =>
      Effect.sync(() => {
        assert.strictEqual(language, "en");
        educationReads++;
        return Option.some(sampleEducation);
      }),
  };
  const documentsLayer = Layer.mergeAll(TwinDocuments.layer, DiscoveryDocuments.layer).pipe(
    Layer.provideMerge(DiscoveryCatalog.layer),
    Layer.provide(SourceData.layer),
    Layer.provide(Layer.merge(Layer.succeed(Data, data), MachineDocumentCache.layer))
  );

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const discovery = yield* DiscoveryDocuments;
    const request = new Request("https://www.remiforge.dev/sample-role.md");
    const responses = [
      yield* twins.home(request),
      yield* discovery.sitemap(request),
      yield* twins.experience(request),
      yield* discovery.aiIndex(request),
      yield* twins.education(request),
    ];

    for (const response of responses) assert.strictEqual(response.status, 200);
    assert.strictEqual(experienceReads, 1, "both families reuse the English Experience read");
    assert.strictEqual(educationReads, 1, "the English Education read is cached");
    assert.strictEqual(catalogImageReads, 2, "one shared catalog projection and one Experience Twin read the image name");
  }).pipe(Effect.provide(documentsLayer));
});
