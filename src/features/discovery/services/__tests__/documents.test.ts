import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { RequiredDataError } from "@/features/data/domain/required";
import { LLMS_TXT_INDEX } from "@/domain/links";
import { NOINDEX_FOLLOW, CACHEABLE_HEADERS } from "@/lib/http";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { buildLlmsTxt } from "@/features/discovery/domain/llms";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { sampleEmployment } from "@/testing/fixtures";
import { DiscoveryDocuments } from "../documents";
import { DEFAULT_LANGUAGE } from "@/domain/language";

// types
import type { SiteLanguage } from "@/domain/language";

const failed = (dataset: string) => Effect.fail(new RequiredDataError({ dataset, message: `test outage: ${dataset}` }));

const availableData = (reads: Array<SiteLanguage>): Data["Service"] => ({
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedSome([sampleEmployment]),
  educationList: () => Effect.succeedSome([]),
  requiredExperienceList: (language: SiteLanguage) =>
    Effect.sync(() => {
      reads.push(language);
      return [sampleEmployment];
    }),
  requiredEducationList: () => Effect.die("discovery documents must not read education"),
});

const unavailableData: Data["Service"] = {
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedNone,
  educationList: () => Effect.succeedNone,
  requiredExperienceList: () => failed("experience list"),
  requiredEducationList: () => failed("education list"),
};

const testLayer = (data: Data["Service"]) => Layer.effect(DiscoveryDocuments, DiscoveryDocuments.make).pipe(Layer.provide(Layer.succeed(Data, data)));

it.effect("robots.txt is a fresh cacheable document on every read", () => {
  const reads: Array<SiteLanguage> = [];

  return Effect.gen(function* () {
    const documents = yield* DiscoveryDocuments;
    const first = yield* documents.robots;
    const second = yield* documents.robots;

    assert.notStrictEqual(first, second);
    assert.deepStrictEqual(reads, []);
    for (const response of [first, second]) {
      assert.strictEqual(response.status, 200);
      assert.strictEqual(response.headers.get("Content-Type"), "text/plain; charset=utf-8");
      assert.strictEqual(response.headers.get("Content-Language"), DEFAULT_LANGUAGE);
      assert.strictEqual(response.headers.get("Content-Location"), "https://www.remiforge.dev/robots.txt");
      assert.strictEqual(response.headers.get("Cache-Control"), CACHEABLE_HEADERS["Cache-Control"]);
      assert.include(response.headers.get("Link") ?? "", LLMS_TXT_INDEX.url);
      assert.strictEqual(yield* Effect.promise(() => response.text()), ROBOTS_TXT);
    }
  }).pipe(Effect.provide(testLayer(availableData(reads))));
});

it.effect("sitemap.xml re-reads the shared canonical slug set from the default language", () => {
  const reads: Array<SiteLanguage> = [];

  return Effect.gen(function* () {
    const documents = yield* DiscoveryDocuments;
    const first = yield* documents.sitemap;
    const second = yield* documents.sitemap;

    assert.notStrictEqual(first, second);
    assert.deepStrictEqual(reads, [DEFAULT_LANGUAGE, DEFAULT_LANGUAGE]);
    for (const response of [first, second]) {
      assert.strictEqual(response.status, 200);
      assert.strictEqual(yield* Effect.promise(() => response.text()), buildSitemapXml([sampleEmployment]));
    }
  }).pipe(Effect.provide(testLayer(availableData(reads))));
});

it.effect("llms.txt re-reads the default-language experience list on every request", () => {
  const reads: Array<SiteLanguage> = [];

  return Effect.gen(function* () {
    const documents = yield* DiscoveryDocuments;
    const first = yield* documents.llms;
    const second = yield* documents.llms;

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
  }).pipe(Effect.provide(testLayer(availableData(reads))));
});

it.effect("sitemap.xml recovers a dataset failure as a fresh non-cacheable 503", () =>
  Effect.gen(function* () {
    const documents = yield* DiscoveryDocuments;
    const first = yield* documents.sitemap;
    const second = yield* documents.sitemap;

    assert.notStrictEqual(first, second);
    for (const response of [first, second]) {
      assert.strictEqual(response.status, 503);
      assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
      assert.strictEqual(response.headers.get("Content-Location"), "https://www.remiforge.dev/sitemap.xml");
      assert.strictEqual(response.headers.get("Retry-After"), "300");
      assert.include(yield* Effect.promise(() => response.text()), "<error>Sitemap is temporarily unavailable.</error>");
    }
  }).pipe(Effect.provide(testLayer(unavailableData)))
);

it.effect("llms.txt recovers a dataset failure as a fresh non-cacheable 503", () =>
  Effect.gen(function* () {
    const documents = yield* DiscoveryDocuments;
    const first = yield* documents.llms;
    const second = yield* documents.llms;

    assert.notStrictEqual(first, second);
    for (const response of [first, second]) {
      assert.strictEqual(response.status, 503);
      assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
      assert.strictEqual(response.headers.get("Content-Location"), LLMS_TXT_INDEX.url);
      assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
      assert.strictEqual(response.headers.get("Retry-After"), "300");
      assert.include(yield* Effect.promise(() => response.text()), "temporarily unavailable");
    }
  }).pipe(Effect.provide(testLayer(unavailableData)))
);
