import { assert, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import { HOME_PATH } from "@/domain/page-paths";
import { staticPageAddress } from "@/domain/pages";
import { RequiredDataError } from "@/domain/errors";
import { UnavailableFallback } from "@/features/unavailable-fallback/services/unavailable-fallback";
import { discoveryDocumentIdentity, MachineDocumentLifecycle, twinIdentity, twinNotFoundResponder } from "../machine-document-lifecycle";

const lifecycleLayer = MachineDocumentLifecycle.layer.pipe(Layer.provide(UnavailableFallback.layer));

it("Twin and Discovery document identities derive from Surface address facts without a runtime", () => {
  const address = staticPageAddress(HOME_PATH);

  assert.deepStrictEqual(twinIdentity(address), {
    kind: "twin",
    canonical: address.canonical,
    contentLocation: address.twinUrl,
  });
  assert.deepStrictEqual(discoveryDocumentIdentity("robots", ROBOTS_URL), {
    kind: "robots",
    contentLocation: ROBOTS_URL,
  });
  assert.deepStrictEqual(discoveryDocumentIdentity("sitemap", SITEMAP_URL), {
    kind: "sitemap",
    contentLocation: SITEMAP_URL,
  });
  assert.deepStrictEqual(discoveryDocumentIdentity("aiIndex", AI_INDEX.url), {
    kind: "aiIndex",
    contentLocation: AI_INDEX.url,
  });
});

it("the twin not-found responder publishes the supplied body with an optional Content-Location", async () => {
  const body = "# Not Found\n";
  const locate = "https://www.remiforge.dev/missing.md";
  const request = new Request(SITEMAP_URL);
  const withoutLocation = twinNotFoundResponder({ body })(request);
  const respondWithLocation = twinNotFoundResponder({ body, contentLocation: locate });
  const withLocation = respondWithLocation(request);
  const repeated = respondWithLocation(request);

  assert.strictEqual(withoutLocation.status, 404);
  assert.strictEqual(withoutLocation.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.strictEqual(withoutLocation.headers.get("Content-Language"), "en");
  assert.strictEqual(withoutLocation.headers.get("Cache-Control"), "no-store");
  assert.strictEqual(withoutLocation.headers.get("X-Robots-Tag"), NOINDEX_FOLLOW);
  assert.isNull(withoutLocation.headers.get("Content-Location"));
  assert.strictEqual(await withoutLocation.text(), body);

  assert.strictEqual(withLocation.status, 404);
  assert.strictEqual(withLocation.headers.get("Content-Location"), locate);
  assert.notStrictEqual(repeated, withLocation, "each request receives an independent Response");
  assert.strictEqual(await withLocation.text(), body);
  assert.strictEqual(await repeated.text(), body);
});

it.effect("cached text is encoded, hashed and prepared once, then served repeatedly", () =>
  Effect.gen(function* () {
    const lifecycle = yield* MachineDocumentLifecycle;
    const text = "Rémi — search, AI input 👋";
    let builds = 0;
    let renders = 0;
    const serve = yield* lifecycle.serveCached(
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
  }).pipe(Effect.provide(lifecycleLayer))
);

it.effect("keyed and cached responders reuse outcome-specific recovery envelopes without caching failed reads", () =>
  Effect.gen(function* () {
    const lifecycle = yield* MachineDocumentLifecycle;
    let bodyReads = 0;
    let fallbackBuilds = 0;
    let notFoundBodyReads = 0;
    const request = new Request(SITEMAP_URL);
    const serveKeyed = yield* lifecycle.serveKeyed(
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
    const serve = yield* lifecycle.serveCached(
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
  }).pipe(Effect.provide(lifecycleLayer))
);

it.effect("keyed not-found facts need no location and still become a no-store 404 Twin", () =>
  Effect.gen(function* () {
    const lifecycle = yield* MachineDocumentLifecycle;
    const identity = twinIdentity(staticPageAddress(HOME_PATH));
    const serveKeyed = yield* lifecycle.serveKeyed(
      () => Effect.succeedNone,
      (text: string) => ({ text, identity }),
      () => ({ identity, body: "unavailable" }),
      () => ({ body: "missing" })
    );

    const response = yield* serveKeyed("missing", new Request(SITEMAP_URL));

    assert.strictEqual(response.status, 404);
    assert.isNull(response.headers.get("Content-Location"));
    assert.strictEqual(response.headers.get("Content-Language"), "en");
    assert.strictEqual(response.headers.get("Cache-Control"), "no-store");
    assert.strictEqual(yield* Effect.promise(() => response.text()), "missing");
  }).pipe(Effect.provide(lifecycleLayer))
);

it.effect("recovery responses at one location stay distinct by document kind", () =>
  Effect.gen(function* () {
    const lifecycle = yield* MachineDocumentLifecycle;
    const unavailable = Effect.fail(new RequiredDataError({ dataset: "test", message: "missing" }));
    const serveSitemap = yield* lifecycle.serveCached(unavailable, String, { kind: "sitemap", contentLocation: SITEMAP_URL }, "sitemap unavailable");
    const serveAiIndex = yield* lifecycle.serveCached(unavailable, String, { kind: "aiIndex", contentLocation: SITEMAP_URL }, "index unavailable");
    const request = new Request(SITEMAP_URL);

    const sitemap = yield* serveSitemap(request);
    const aiIndex = yield* serveAiIndex(request);

    assert.strictEqual(sitemap.headers.get("Content-Type"), "application/xml; charset=utf-8");
    assert.strictEqual(aiIndex.headers.get("Content-Type"), "text/markdown; charset=utf-8");
    assert.strictEqual(yield* Effect.promise(() => sitemap.text()), "sitemap unavailable");
    assert.strictEqual(yield* Effect.promise(() => aiIndex.text()), "index unavailable");
  }).pipe(Effect.provide(lifecycleLayer))
);

it.effect("fallback eviction retains recently used document locations", () =>
  Effect.gen(function* () {
    const lifecycle = yield* MachineDocumentLifecycle;
    const readFallback = Effect.fnUntraced(function* (index: number, body: string) {
      const contentLocation = `https://www.remiforge.dev/fallback-${index}.xml`;
      const serve = yield* lifecycle.serveCached(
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
  }).pipe(Effect.provide(lifecycleLayer))
);
