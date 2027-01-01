import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { SITEMAP_URL } from "@/domain/links";
import { RequiredDataError } from "@/domain/errors";
import { UnavailableFallback } from "@/features/unavailable-fallback/services/unavailable-fallback";
import { MachineDocumentCache } from "../machine-document-cache";

const cacheLayer = MachineDocumentCache.layer.pipe(Layer.provide(UnavailableFallback.layer));

it.effect("cached text is encoded, hashed and prepared once, then served repeatedly", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    const text = "Rémi — search, AI input 👋";
    let builds = 0;
    let renders = 0;
    const serve = yield* cache.serveCached(
      Effect.sync(() => {
        builds++;
        return { text };
      }),
      ({ text }) => {
        renders++;
        return text;
      },
      { kind: "sitemap", contentLocation: SITEMAP_URL },
      "unavailable"
    );

    const request = new Request(SITEMAP_URL);
    const first = yield* serve(request);
    const second = yield* serve(request);

    assert.notStrictEqual(second, first, "each request receives an independent Response");
    assert.strictEqual(builds, 1);
    assert.strictEqual(renders, 1);
    assert.strictEqual(yield* Effect.promise(() => first.text()), text);
    assert.strictEqual(yield* Effect.promise(() => second.text()), text);
    assert.strictEqual(first.headers.get("Content-Length"), `${new TextEncoder().encode(text).byteLength}`);
    assert.match(first.headers.get("ETag") ?? "", /^"[a-f0-9]{64}"$/);
    assert.strictEqual(second.headers.get("ETag"), first.headers.get("ETag"));
  }).pipe(Effect.provide(cacheLayer))
);

it.effect("keyed and cached responders reuse outcome-specific recovery envelopes without caching failed reads", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    let bodyReads = 0;
    let fallbackBuilds = 0;
    let notFoundBodyReads = 0;
    const request = new Request(SITEMAP_URL);
    const serveKeyed = yield* cache.serveKeyed(
      (key: string) =>
        key === "available"
          ? Effect.succeedSome(new URL(SITEMAP_URL).pathname)
          : key === "missing"
            ? Effect.succeedNone
            : Effect.fail(new RequiredDataError({ dataset: "test", message: "missing" })),
      (text) => ({ text, identity: { kind: "sitemap", contentLocation: SITEMAP_URL } }),
      () => {
        fallbackBuilds++;
        return {
          identity: { kind: "sitemap", contentLocation: SITEMAP_URL },
          get body() {
            bodyReads++;
            return "unavailable";
          },
        };
      },
      () => ({
        kind: "twin",
        outcome: "notFound",
        get body() {
          notFoundBodyReads++;
          return "missing";
        },
        contentLocation: SITEMAP_URL,
      })
    );
    const succeeded = yield* serveKeyed("available", request);
    const cachedSuccess = yield* serveKeyed("available", request);

    assert.strictEqual(yield* Effect.promise(() => succeeded.text()), new URL(SITEMAP_URL).pathname);
    assert.strictEqual(cachedSuccess.status, 200);
    assert.strictEqual(fallbackBuilds, 0, "successful keyed reads do not construct their fallback");
    assert.strictEqual(bodyReads, 0, "a successful keyed read performs no fallback work");

    const firstNotFound = yield* serveKeyed("missing", request);
    const secondNotFound = yield* serveKeyed("missing", request);

    assert.notStrictEqual(secondNotFound, firstNotFound);
    assert.strictEqual(notFoundBodyReads, 1, "repeated misses reuse the prepared not-found envelope");
    assert.strictEqual(fallbackBuilds, 0, "a miss never constructs an unavailable fallback");
    assert.strictEqual(bodyReads, 0, "not-found and unavailable envelopes at one location stay independent");
    for (const response of [firstNotFound, secondNotFound]) {
      assert.strictEqual(response.status, 404);
      assert.strictEqual(response.headers.get("Content-Location"), SITEMAP_URL);
      assert.strictEqual(yield* Effect.promise(() => response.text()), "missing");
    }

    const firstKeyedFallback = yield* serveKeyed("unavailable", request);
    const secondKeyedFallback = yield* serveKeyed("unavailable", request);

    assert.strictEqual(fallbackBuilds, 2, "only the two failed reads construct a fallback");
    assert.strictEqual(bodyReads, 1, "repeated keyed failures reuse the prepared fallback");
    assert.notStrictEqual(secondKeyedFallback, firstKeyedFallback);
    for (const response of [firstKeyedFallback, secondKeyedFallback]) {
      assert.strictEqual(response.status, 503);
      assert.strictEqual(response.headers.get("Content-Location"), SITEMAP_URL);
      assert.strictEqual(yield* Effect.promise(() => response.text()), "unavailable");
    }

    let reads = 0;
    const serve = yield* cache.serveCached(
      Effect.suspend(() => {
        reads++;
        return Effect.fail(new RequiredDataError({ dataset: "test", message: "missing" }));
      }),
      String,
      { kind: "sitemap", contentLocation: SITEMAP_URL },
      "unavailable"
    );
    const first = yield* serve(new Request(SITEMAP_URL, { headers: { "If-None-Match": "*" } }));
    const second = yield* serve(request);

    assert.strictEqual(reads, 2, "a cached handler retries its failed build");
    assert.notStrictEqual(first, second);
    assert.strictEqual(first.status, 503, "a stale validator cannot turn an unavailable fallback into a 304");
    assert.strictEqual(first.headers.get("Cache-Control"), "no-store");
    assert.isNull(first.headers.get("ETag"));
    for (const response of [first, second]) {
      assert.strictEqual(response.status, 503);
      assert.strictEqual(response.headers.get("Content-Location"), SITEMAP_URL);
      assert.strictEqual(yield* Effect.promise(() => response.text()), "unavailable");
    }
    assert.strictEqual(bodyReads, 1, "keyed and cached handlers share one prepared fallback per document location");
  }).pipe(Effect.provide(cacheLayer))
);

it.effect("recovery responses at one location stay distinct by document kind", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    const unavailable = Effect.fail(new RequiredDataError({ dataset: "test", message: "missing" }));
    const serveSitemap = yield* cache.serveCached(unavailable, String, { kind: "sitemap", contentLocation: SITEMAP_URL }, "sitemap unavailable");
    const serveAiIndex = yield* cache.serveCached(unavailable, String, { kind: "aiIndex", contentLocation: SITEMAP_URL }, "index unavailable");
    const request = new Request(SITEMAP_URL);

    const sitemap = yield* serveSitemap(request);
    const aiIndex = yield* serveAiIndex(request);

    assert.strictEqual(sitemap.headers.get("Content-Type"), "application/xml; charset=utf-8");
    assert.strictEqual(aiIndex.headers.get("Content-Type"), "text/markdown; charset=utf-8");
    assert.strictEqual(yield* Effect.promise(() => sitemap.text()), "sitemap unavailable");
    assert.strictEqual(yield* Effect.promise(() => aiIndex.text()), "index unavailable");
  }).pipe(Effect.provide(cacheLayer))
);

it.effect("fallback eviction retains recently used document locations", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    const readFallback = Effect.fnUntraced(function* (index: number, body: string) {
      const contentLocation = `https://www.remiforge.dev/fallback-${index}.xml`;
      const serve = yield* cache.serveCached(
        Effect.fail(new RequiredDataError({ dataset: "test", message: "missing" })),
        String,
        { kind: "sitemap", contentLocation },
        body
      );
      const response = yield* serve(new Request(contentLocation));
      return yield* Effect.promise(() => response.text());
    });

    for (let index = 0; index < 100; index++) yield* readFallback(index, `old-${index}`);
    assert.strictEqual(yield* readFallback(0, "new-0"), "old-0", "a cache hit refreshes recency");

    yield* readFallback(100, "old-100");

    assert.strictEqual(yield* readFallback(1, "new-1"), "new-1", "the least recently used location is evicted");
    assert.strictEqual(yield* readFallback(0, "latest-0"), "old-0", "the recently used location survives eviction");
  }).pipe(Effect.provide(cacheLayer))
);
