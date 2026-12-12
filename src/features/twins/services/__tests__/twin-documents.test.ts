import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { SourceData } from "@/features/data/services/source-data";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { sampleEducation, sampleEmployment } from "@/testing/fixtures";
import { unavailableData } from "@/testing/data";
import { TwinDocuments } from "../twin-documents";

const testLayer = (data: Data["Service"]) =>
  TwinDocuments.layer.pipe(Layer.provide(SourceData.layer), Layer.provide(Layer.merge(Layer.succeed(Data, data), MachineDocumentCache.layer)));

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
