// The one service behind robots.txt, sitemap.xml and llms.txt: every document is rebuilt per
// request from the same Datasets accessor, and each owns the failure envelope its format can carry

import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Datasets } from "@/features/data/services/datasets";
import { RequiredDataError } from "@/features/data/domain/required";
import { LLMS_TXT_INDEX } from "@/domain/discovery";
import { NOINDEX_FOLLOW } from "@/domain/http";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { buildLlmsTxt } from "@/features/discovery/domain/llms";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { CACHEABLE_HEADERS } from "@/lib/http-response";
import { sampleEmployment } from "@/testing/fixtures";
import { DiscoveryDocuments } from "../documents";
import { DEFAULT_LANGUAGE } from "@/domain/constants";

// types
import type { PreferredLanguage } from "@/domain/models";

const failed = (dataset: string) => Effect.fail(new RequiredDataError({ dataset, message: `test outage: ${dataset}` }));

// The sitemap and the index both read the default language; a stub records each access so a test
// can prove neither document negotiates a language of its own
const availableDatasets = (reads: Array<PreferredLanguage>) => ({
  experienceList: (language: PreferredLanguage) =>
    Effect.sync(() => {
      reads.push(language);
      return [sampleEmployment];
    }),
  educationList: () => Effect.die("discovery documents must not read education"),
});

const unavailableDatasets = {
  experienceList: () => failed("experience list"),
  educationList: () => failed("education list"),
};

const testLayer = (datasets: Datasets["Service"]) => DiscoveryDocuments.layer.pipe(Layer.provide(Layer.succeed(Datasets, datasets)));

it.effect("robots.txt is a fresh cacheable document on every read", () => {
  const reads: Array<PreferredLanguage> = [];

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
      // Every discovery text advertises the AI index without linking itself
      assert.include(response.headers.get("Link") ?? "", LLMS_TXT_INDEX.url);
      assert.strictEqual(yield* Effect.promise(() => response.text()), ROBOTS_TXT);
    }
  }).pipe(Effect.provide(testLayer(availableDatasets(reads))));
});

it.effect("sitemap.xml re-reads the shared canonical slug set from the default language", () => {
  const reads: Array<PreferredLanguage> = [];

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
  }).pipe(Effect.provide(testLayer(availableDatasets(reads))));
});

it.effect("llms.txt re-reads the default-language experience list on every request", () => {
  const reads: Array<PreferredLanguage> = [];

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
  }).pipe(Effect.provide(testLayer(availableDatasets(reads))));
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
  }).pipe(Effect.provide(testLayer(unavailableDatasets)))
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
  }).pipe(Effect.provide(testLayer(unavailableDatasets)))
);
