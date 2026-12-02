import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { RequiredDataError } from "@/features/data/domain/required";
import { STATIC_PAGES } from "@/domain/pages";
import { HOME_PATH } from "@/domain/constants";
import { NOINDEX_FOLLOW } from "@/lib/http";
import { sampleEmployment } from "@/testing/fixtures";
import { Markdown } from "../markdown";

const failed = (dataset: string) => Effect.fail(new RequiredDataError({ dataset, message: `test outage: ${dataset}` }));

const unavailableData: Data["Service"] = {
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedNone,
  educationList: () => Effect.succeedNone,
  requiredExperienceList: () => failed("experience list"),
  requiredEducationList: () => failed("education list"),
};

const availableData: Data["Service"] = {
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedSome([sampleEmployment]),
  educationList: () => Effect.succeedSome([]),
  requiredExperienceList: () => Effect.succeed([sampleEmployment]),
  requiredEducationList: () => Effect.succeed([]),
};

const testLayer = (data: Data["Service"]) => Layer.effect(Markdown, Markdown.make).pipe(Layer.provide(Layer.succeed(Data, data)));

it.effect("Markdown.layer composes its dataset dependency and serves an English source document", () =>
  Effect.gen(function* () {
    const markdown = yield* Markdown;
    const response = yield* markdown.pages[HOME_PATH](new Request("https://www.remiforge.dev/index.md?lang=pl"));

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.headers.get("Content-Language"), "en");
    assert.include(yield* Effect.promise(() => response.text()), STATIC_PAGES[HOME_PATH].copy.heading);
  }).pipe(Effect.provide(testLayer(availableData)))
);

it.effect("an unparseable experience address is a 404 without a fabricated location", () =>
  Effect.gen(function* () {
    const markdown = yield* Markdown;
    const response = yield* markdown.experience(new Request("https://www.remiforge.dev/parent/child.md?lang=en"));

    assert.strictEqual(response.status, 404);
    assert.strictEqual(response.headers.get("Content-Language"), "en");
    assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
    assert.isNull(response.headers.get("Content-Location"));
    assert.include(yield* Effect.promise(() => response.text()), "No page for this address.");
  }).pipe(Effect.provide(testLayer(availableData)))
);

it.effect("Markdown page and experience documents recover required-data failures as fresh non-cacheable 503 responses", () =>
  Effect.gen(function* () {
    const markdown = yield* Markdown;
    const responses = [
      [yield* markdown.pages[HOME_PATH](new Request("https://www.remiforge.dev/index.md?lang=en")), "https://www.remiforge.dev/index.md"],
      [yield* markdown.experience(new Request("https://www.remiforge.dev/sample-role.md?lang=en")), "https://www.remiforge.dev/sample-role.md"],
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
