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

it.effect("data-backed handlers prepare unavailable envelopes only on failure and return independent responses", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    let contentLocationReads = 0;
    const fallback: UnavailableDocument = {
      kind: "sitemap",
      outcome: "unavailable",
      body: "unavailable",
      get contentLocation() {
        contentLocationReads++;
        return SITEMAP_URL;
      },
    };
    const request = new Request(SITEMAP_URL);
    const read = Effect.fail(new RequiredDataError({ dataset: "test", message: "missing" }));
    const serve = cache.serve(read, fallback);

    const succeeded = yield* cache.serve(
      Effect.succeed((request) => new Response(new URL(request.url).pathname)),
      fallback
    )(request);
    assert.strictEqual(yield* Effect.promise(() => succeeded.text()), new URL(SITEMAP_URL).pathname);
    assert.strictEqual(contentLocationReads, 0, "a successful read performs no fallback work");

    const first = yield* serve(new Request(SITEMAP_URL, { headers: { "If-None-Match": "*" } }));
    const preparedContentLocationReads = contentLocationReads;
    const second = yield* serve(request);

    assert.isAbove(preparedContentLocationReads, 0);
    assert.strictEqual(contentLocationReads, preparedContentLocationReads, "later failures reuse the prepared envelope");
    assert.notStrictEqual(first, second);
    assert.strictEqual(first.status, 503, "a stale validator cannot turn an unavailable fallback into a 304");
    assert.strictEqual(first.headers.get("Cache-Control"), "no-store");
    assert.isNull(first.headers.get("ETag"));
    for (const response of [first, second]) {
      assert.strictEqual(response.status, 503);
      assert.strictEqual(response.headers.get("Content-Location"), SITEMAP_URL);
      assert.strictEqual(yield* Effect.promise(() => response.text()), "unavailable");
    }
  }).pipe(Effect.provide(MachineDocumentCache.layer))
);
