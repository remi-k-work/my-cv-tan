import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { HOME_URL } from "@/domain/site";
import { RequiredDataError } from "@/domain/errors";
import { machineDocumentResponse, serveMachineDocument } from "../machine-documents";

import type { MachineDocument, UnavailableDocument } from "../machine-documents";

const CACHEABLE = "public, max-age=3600, stale-while-revalidate=86400";
const ETAG = '"test-etag"';
const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();
const encoded = (text: string) => {
  const body = TEXT_ENCODER.encode(text);
  return { body, contentLength: body.byteLength, etag: ETAG } as const;
};

const cases: ReadonlyArray<{
  readonly document: MachineDocument;
  readonly status: number;
  readonly type: string;
  readonly cache: string;
  readonly robots: string;
  readonly language?: string;
  readonly retryAfter?: string;
}> = [
  {
    document: { kind: "twin", outcome: "ok", ...encoded("home"), canonical: HOME_URL, contentLocation: "https://www.remiforge.dev/index.md" },
    status: 200,
    type: "text/markdown; charset=utf-8",
    language: "en",
    cache: CACHEABLE,
    robots: INDEXABLE_ROBOTS,
  },
  {
    document: { kind: "twin", outcome: "notFound", body: "missing" },
    status: 404,
    type: "text/markdown; charset=utf-8",
    language: "en",
    cache: "no-store",
    robots: NOINDEX_FOLLOW,
  },
  {
    document: { kind: "twin", outcome: "unavailable", body: "unavailable", contentLocation: "https://www.remiforge.dev/missing.md" },
    status: 503,
    type: "text/markdown; charset=utf-8",
    language: "en",
    cache: "no-store",
    robots: NOINDEX_FOLLOW,
    retryAfter: "300",
  },
  {
    document: { kind: "aiIndex", outcome: "ok", ...encoded("index"), contentLocation: AI_INDEX.url },
    status: 200,
    type: "text/markdown; charset=utf-8",
    language: "en",
    cache: CACHEABLE,
    robots: NOINDEX_FOLLOW,
  },
  {
    document: { kind: "aiIndex", outcome: "unavailable", body: "unavailable", contentLocation: AI_INDEX.url },
    status: 503,
    type: "text/markdown; charset=utf-8",
    language: "en",
    cache: "no-store",
    robots: NOINDEX_FOLLOW,
    retryAfter: "300",
  },
  {
    document: { kind: "robots", outcome: "ok", ...encoded("robots"), contentLocation: ROBOTS_URL },
    status: 200,
    type: "text/plain; charset=utf-8",
    cache: CACHEABLE,
    robots: NOINDEX_FOLLOW,
  },
  {
    document: { kind: "sitemap", outcome: "ok", ...encoded("sitemap"), contentLocation: SITEMAP_URL },
    status: 200,
    type: "application/xml; charset=utf-8",
    cache: CACHEABLE,
    robots: NOINDEX_FOLLOW,
  },
  {
    document: { kind: "sitemap", outcome: "unavailable", body: "unavailable", contentLocation: SITEMAP_URL },
    status: 503,
    type: "application/xml; charset=utf-8",
    cache: "no-store",
    robots: NOINDEX_FOLLOW,
    retryAfter: "300",
  },
];

it("machine responses derive their complete HTTP envelope from document kind and outcome", async () => {
  for (const { document, status, type, cache, robots, language, retryAfter } of cases) {
    const response = machineDocumentResponse(document)(new Request(ROBOTS_URL));
    const name = `${document.kind}/${document.outcome}`;

    assert.strictEqual(response.status, status, name);
    assert.strictEqual(response.headers.get("Content-Type"), type, name);
    assert.strictEqual(response.headers.get("Content-Language"), language ?? null, name);
    assert.strictEqual(response.headers.get("X-Content-Type-Options"), "nosniff", name);
    assert.strictEqual(response.headers.get("Cache-Control"), cache, name);
    assert.strictEqual(response.headers.get("X-Robots-Tag"), robots, name);
    assert.strictEqual(response.headers.get("Retry-After"), retryAfter ?? null, name);
    assert.strictEqual(response.headers.get("Content-Location"), document.contentLocation ?? null, name);
    assert.strictEqual(response.headers.get("ETag"), document.outcome === "ok" ? document.etag : null, name);
    assert.strictEqual(response.headers.get("Content-Length"), document.outcome === "ok" ? `${document.contentLength}` : null, name);
    assert.isNull(response.headers.get("Vary"), name);
    assert.strictEqual(await response.text(), typeof document.body === "string" ? document.body : TEXT_DECODER.decode(document.body), name);

    const links = response.headers.get("Link") ?? "";
    if (document.kind === "aiIndex") {
      assert.isNull(response.headers.get("Link"), "the AI index must not link to itself");
    } else {
      assert.include(links, AI_INDEX.url, name);
    }
    if (document.kind === "twin" && document.outcome === "ok") assert.include(links, `<${document.canonical}>; rel="canonical"`);
  }
});

it("a prepared responder builds metadata once and keeps HEAD and revalidation body-free", async () => {
  let bodyReads = 0;
  let contentLengthReads = 0;
  const body = TEXT_ENCODER.encode("Rémi 👋");
  const document: MachineDocument = {
    kind: "robots",
    outcome: "ok",
    get body() {
      bodyReads++;
      return body;
    },
    get contentLength() {
      contentLengthReads++;
      return body.byteLength;
    },
    etag: ETAG,
    contentLocation: ROBOTS_URL,
  };
  const respond = machineDocumentResponse(document);

  const head = respond(new Request(ROBOTS_URL, { method: "HEAD" }));
  assert.strictEqual(head.status, 200);
  assert.strictEqual(await head.text(), "");
  assert.strictEqual(head.headers.get("ETag"), ETAG);
  assert.strictEqual(head.headers.get("Content-Length"), `${body.byteLength}`);

  const notModified = respond(new Request(ROBOTS_URL, { headers: { "If-None-Match": `"outdated", W/${ETAG}` } }));
  assert.strictEqual(notModified.status, 304);
  assert.strictEqual(await notModified.text(), "");
  assert.strictEqual(notModified.headers.get("ETag"), ETAG);
  assert.strictEqual(notModified.headers.get("Content-Location"), ROBOTS_URL);
  assert.strictEqual(notModified.headers.get("Cache-Control"), CACHEABLE);
  assert.strictEqual(notModified.headers.get("Content-Length"), `${body.byteLength}`);
  assert.strictEqual(bodyReads, 0);

  const changed = respond(new Request(ROBOTS_URL, { headers: { "If-None-Match": '"outdated"' } }));
  assert.strictEqual(changed.status, 200);
  assert.strictEqual(changed.headers.get("Content-Length"), `${body.byteLength}`);
  assert.strictEqual(await changed.text(), "Rémi 👋");
  assert.strictEqual(bodyReads, 1);
  assert.strictEqual(contentLengthReads, 1, "response metadata is prepared once, not once per request");
});

it.effect("data-backed handlers prepare unavailable envelopes only on failure and return independent responses", () =>
  Effect.gen(function* () {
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
    const serve = serveMachineDocument(read, fallback);

    const succeeded = yield* serveMachineDocument(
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
  })
);
