import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { RequiredDataError } from "@/features/data/domain/required";
import { AI_INDEX } from "@/domain/links";
import { NOINDEX_FOLLOW } from "@/lib/http";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { sampleEmployment } from "@/testing/fixtures";
import { DiscoveryDocuments } from "../discovery-documents";
import { SOURCE_LANGUAGE } from "@/domain/language";

import type { SiteLanguage } from "@/domain/language";

const failed = (dataset: string) => Effect.fail(new RequiredDataError({ dataset, message: `test unavailable: ${dataset}` }));

const availableData = (reads: Array<SiteLanguage>): Data["Service"] => ({
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedSome([sampleEmployment]),
  educationList: () => Effect.succeedSome([]),
  sourceExperienceList: Effect.sync(() => {
    reads.push(SOURCE_LANGUAGE);
    return [sampleEmployment];
  }),
  sourceEducationList: Effect.die("discovery documents must not read education"),
});

const unavailableData: Data["Service"] = {
  randomPageHighlights: () => Effect.succeedNone,
  experienceList: () => Effect.succeedNone,
  educationList: () => Effect.succeedNone,
  sourceExperienceList: failed("experience list"),
  sourceEducationList: failed("education list"),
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
      assert.strictEqual(response.headers.get("Content-Language"), SOURCE_LANGUAGE);
      assert.strictEqual(response.headers.get("Content-Location"), "https://www.remiforge.dev/robots.txt");
      assert.strictEqual(response.headers.get("Cache-Control"), "public, max-age=3600, stale-while-revalidate=86400");
      assert.include(response.headers.get("Link") ?? "", AI_INDEX.url);
      assert.notInclude(response.headers.get("Link") ?? "", "/robots.txt");
      assert.strictEqual(yield* Effect.promise(() => response.text()), ROBOTS_TXT);
    }
  }).pipe(Effect.provide(testLayer(availableData(reads))));
});

it.effect("sitemap.xml and llms.txt re-read English source content on every request", () => {
  const reads: Array<SiteLanguage> = [];

  return Effect.gen(function* () {
    const service = yield* DiscoveryDocuments;
    const documents = [
      {
        read: service.sitemap,
        contentType: "application/xml; charset=utf-8",
        contentLocation: "https://www.remiforge.dev/sitemap.xml",
        build: buildSitemapXml,
      },
      { read: service.aiIndex, contentType: "text/plain; charset=utf-8", contentLocation: AI_INDEX.url, build: buildAiIndex },
    ] as const;

    for (const document of documents) {
      const first = yield* document.read;
      const second = yield* document.read;

      assert.notStrictEqual(first, second);
      assert.deepStrictEqual(reads.splice(0), [SOURCE_LANGUAGE, SOURCE_LANGUAGE]);
      for (const response of [first, second]) {
        assert.strictEqual(response.status, 200);
        assert.strictEqual(response.headers.get("Content-Type"), document.contentType);
        assert.strictEqual(response.headers.get("Content-Language"), SOURCE_LANGUAGE);
        assert.strictEqual(response.headers.get("Content-Location"), document.contentLocation);
        assert.strictEqual(response.headers.get("Cache-Control"), "public, max-age=3600, stale-while-revalidate=86400");
        assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
        assert.isNull(response.headers.get("Vary"));
        if (document.contentLocation === AI_INDEX.url) {
          assert.isNull(response.headers.get("Link"), "the AI index must not advertise itself");
        } else {
          assert.include(response.headers.get("Link") ?? "", AI_INDEX.url);
          assert.notInclude(response.headers.get("Link") ?? "", document.contentLocation);
        }
        assert.strictEqual(yield* Effect.promise(() => response.text()), document.build([sampleEmployment]));
      }
    }
  }).pipe(Effect.provide(testLayer(availableData(reads))));
});

it.effect("sitemap.xml and llms.txt recover dataset failures as fresh non-cacheable 503 responses", () =>
  Effect.gen(function* () {
    const service = yield* DiscoveryDocuments;
    const documents = [
      { read: service.sitemap, contentLocation: "https://www.remiforge.dev/sitemap.xml", fallback: "<error>Sitemap is temporarily unavailable.</error>" },
      { read: service.aiIndex, contentLocation: AI_INDEX.url, fallback: "temporarily unavailable" },
    ] as const;

    for (const document of documents) {
      const first = yield* document.read;
      const second = yield* document.read;

      assert.notStrictEqual(first, second);
      for (const response of [first, second]) {
        assert.strictEqual(response.status, 503);
        assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
        assert.strictEqual(response.headers.get("Content-Location"), document.contentLocation);
        assert.strictEqual(response.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
        assert.strictEqual(response.headers.get("Retry-After"), "300");
        assert.include(yield* Effect.promise(() => response.text()), document.fallback);
      }
    }
  }).pipe(Effect.provide(testLayer(unavailableData)))
);
