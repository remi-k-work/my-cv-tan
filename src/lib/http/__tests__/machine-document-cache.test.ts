import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { SITEMAP_URL } from "@/domain/links";
import { RequiredDataError } from "@/domain/errors";
import { MachineDocumentCache } from "../machine-document-cache";

import type { UnavailableDocument } from "../machine-documents";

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
  }).pipe(Effect.provide(MachineDocumentCache.layer))
);

it.effect("direct and cached handlers prepare fallbacks only on failure and return independent responses", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    let bodyReads = 0;
    const fallback: UnavailableDocument = {
      kind: "sitemap",
      outcome: "unavailable",
      get body() {
        bodyReads++;
        return "unavailable";
      },
      contentLocation: SITEMAP_URL,
    };
    const request = new Request(SITEMAP_URL);
    const succeeded = yield* cache.serve(
      Effect.succeed((request) => new Response(new URL(request.url).pathname)),
      fallback,
      request
    );

    assert.strictEqual(yield* Effect.promise(() => succeeded.text()), new URL(SITEMAP_URL).pathname);
    assert.strictEqual(bodyReads, 0, "a successful direct read performs no fallback work");

    const failure = Effect.fail(new RequiredDataError({ dataset: "test", message: "missing" }));
    const firstDirectFallback = yield* cache.serve(failure, fallback, request);
    const secondDirectFallback = yield* cache.serve(failure, fallback, request);

    assert.strictEqual(bodyReads, 1, "repeated direct failures reuse the prepared fallback");
    assert.notStrictEqual(secondDirectFallback, firstDirectFallback);
    for (const response of [firstDirectFallback, secondDirectFallback]) {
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
    assert.strictEqual(bodyReads, 1, "direct and cached handlers share one prepared fallback per document location");
  }).pipe(Effect.provide(MachineDocumentCache.layer))
);

it.effect("fallback eviction retains recently used document locations", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    const readFallback = Effect.fnUntraced(function* (index: number, body: string) {
      const contentLocation = `https://www.remiforge.dev/fallback-${index}.md`;
      const response = yield* cache.serve(
        Effect.fail(new RequiredDataError({ dataset: "test", message: "missing" })),
        { kind: "twin", outcome: "unavailable", body, contentLocation },
        new Request(contentLocation)
      );
      return yield* Effect.promise(() => response.text());
    });

    for (let index = 0; index < 100; index++) yield* readFallback(index, `old-${index}`);
    assert.strictEqual(yield* readFallback(0, "new-0"), "old-0", "a cache hit refreshes recency");

    yield* readFallback(100, "old-100");

    assert.strictEqual(yield* readFallback(1, "new-1"), "new-1", "the least recently used location is evicted");
    assert.strictEqual(yield* readFallback(0, "latest-0"), "old-0", "the recently used location survives eviction");
  }).pipe(Effect.provide(MachineDocumentCache.layer))
);
