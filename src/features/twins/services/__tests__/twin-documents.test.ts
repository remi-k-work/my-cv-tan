import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { SourceData } from "@/features/data/services/source-data";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { experiencePageAddress } from "@/domain/experience-address";
import { sampleEducation, sampleEmployment } from "@/testing/fixtures";
import { unavailableData } from "@/testing/data";
import { TwinDocuments } from "../twin-documents";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";

const testLayer = (data: Data["Service"]) =>
  TwinDocuments.layer.pipe(
    Layer.provideMerge(DiscoveryCatalog.layer),
    Layer.provide(SourceData.layer),
    Layer.provide(Layer.merge(Layer.succeed(Data, data), MachineDocumentCache.layer))
  );

it.effect("static and experience Twins recover required-data failures as 503 responses", () =>
  Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const request = new Request("https://www.remiforge.dev/sample-role.md?lang=en");
    const responses = [yield* twins.home(request), yield* twins.education(request), yield* twins.experience(request)];

    for (const response of responses) {
      assert.strictEqual(response.status, 503);
      assert.include(yield* Effect.promise(() => response.text()), "temporarily unavailable");
    }
  }).pipe(Effect.provide(testLayer(unavailableData)))
);

it.effect("the education Twin does not depend on Experience content", () => {
  const data: Data["Service"] = { ...unavailableData, educationList: () => Effect.succeedSome(sampleEducation) };

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const education = yield* twins.education(new Request("https://www.remiforge.dev/education.md"));
    const home = yield* twins.home(new Request("https://www.remiforge.dev/index.md"));

    assert.strictEqual(education.status, 200);
    assert.include(yield* Effect.promise(() => education.text()), "## Education");
    assert.strictEqual(home.status, 503);
  }).pipe(Effect.provide(testLayer(data)));
});

it.effect("a disallowed Experience is neither built nor served as a Twin", () => {
  let projectionReads = 0;
  const disallowed = {
    ...sampleEmployment,
    slug: "api/rpc/data",
    get txt() {
      projectionReads++;
      return sampleEmployment.txt;
    },
  };
  const data: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: () => Effect.succeedSome([disallowed]),
    educationList: () => Effect.succeedNone,
  };

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const address = experiencePageAddress(disallowed.slug);
    const response = yield* twins.experience(new Request(address.twinUrl));
    const home = yield* twins.home(new Request(address.twinUrl));

    assert.strictEqual(response.status, 404);
    assert.strictEqual(response.headers.get("Content-Location"), address.twinUrl);
    assert.notInclude(yield* Effect.promise(() => home.text()), address.twinUrl);
    assert.strictEqual(projectionReads, 0);
  }).pipe(Effect.provide(testLayer(data)));
});

it.effect("an Experience Twin uses the same deduped source record as the Discovery catalog", () => {
  let duplicateProjectionReads = 0;
  const accepted = { ...sampleEmployment, txt: "Accepted source." };
  const duplicate = {
    ...sampleEmployment,
    get txt() {
      duplicateProjectionReads++;
      return "Rejected duplicate.";
    },
  };
  const data: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: () => Effect.succeedSome([accepted, duplicate]),
    educationList: () => Effect.succeedNone,
  };

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const response = yield* twins.experience(new Request(experiencePageAddress(accepted.slug).twinUrl));
    const body = yield* Effect.promise(() => response.text());

    assert.strictEqual(response.status, 200);
    assert.include(body, "Accepted source.");
    assert.notInclude(body, "Rejected duplicate.");
    assert.strictEqual(duplicateProjectionReads, 0, "the rejected record is never projected into a Twin");
  }).pipe(Effect.provide(testLayer(data)));
});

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
    const documents = [
      ["home", twins.home],
      ["education", twins.education],
      ["contact", twins.contact],
      ["experience", twins.experience],
    ] as const;

    for (const [name, read] of documents) {
      const first = yield* read(request);
      const second = yield* read(request);
      const etag = first.headers.get("ETag") ?? "";

      assert.match(etag, /^"[a-f0-9]{64}"$/, name);
      assert.strictEqual(second.headers.get("ETag"), etag, `${name} reuses its strong ETag`);
      for (const response of [first, second]) {
        assert.strictEqual(response.status, 200, name);
        yield* Effect.promise(() => response.text());
      }
    }

    assert.strictEqual(experienceReads, 1, "the shared experience read runs once");
    assert.strictEqual(educationReads, 1, "the shared education read runs once");
  }).pipe(Effect.provide(testLayer(availableData)));
});
