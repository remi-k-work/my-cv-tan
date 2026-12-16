import { assert, it } from "@effect/vitest";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { CONTENT_SIGNAL } from "@/domain/crawl-policy";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { HOME_URL } from "@/domain/site";
import { machineDocumentResponse } from "../machine-documents";

import type { MachineDocument } from "../machine-documents";

const CACHEABLE = "public, max-age=3600, stale-while-revalidate=86400";
const ETAG = '"test-etag"';
const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();
const encoded = (text: string) => {
  const body = TEXT_ENCODER.encode(text);
  return { body, etag: ETAG } as const;
};

// Compile-time guards keep impossible response envelopes out of the Machine document union
export const servedTwin: MachineDocument = {
  kind: "twin",
  outcome: "ok",
  ...encoded("home"),
  canonical: HOME_URL,
  contentLocation: "https://www.remiforge.dev/index.md",
};

// @ts-expect-error robots.txt has no data dependency, so it can never be unavailable
export const unavailableRobots: MachineDocument = { kind: "robots", outcome: "unavailable", body: "", contentLocation: ROBOTS_URL };

// @ts-expect-error only a Twin has a slug that can miss, so only a Twin can be not found
export const missingAiIndex: MachineDocument = { kind: "aiIndex", outcome: "notFound", body: "", contentLocation: AI_INDEX.url };

// @ts-expect-error a served Twin must name its canonical page, not only its own location
export const servedTwinWithoutCanonical: MachineDocument = {
  kind: "twin",
  outcome: "ok",
  ...encoded("home"),
  contentLocation: AI_INDEX.url,
};

// @ts-expect-error every cacheable document must carry the strong ETag of its cached body
export const servedTwinWithoutEtag: MachineDocument = {
  kind: "twin",
  outcome: "ok",
  body: TEXT_ENCODER.encode("home"),
  canonical: HOME_URL,
  contentLocation: "https://www.remiforge.dev/index.md",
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
    assert.strictEqual(response.headers.get("Content-Signal"), CONTENT_SIGNAL, name);
    assert.strictEqual(response.headers.get("Cache-Control"), cache, name);
    assert.strictEqual(response.headers.get("X-Robots-Tag"), robots, name);
    assert.strictEqual(response.headers.get("Retry-After"), retryAfter ?? null, name);
    assert.strictEqual(response.headers.get("Content-Location"), document.contentLocation ?? null, name);
    assert.strictEqual(response.headers.get("ETag"), document.outcome === "ok" ? document.etag : null, name);
    const contentLength = typeof document.body === "string" ? TEXT_ENCODER.encode(document.body).byteLength : document.body.byteLength;
    assert.strictEqual(response.headers.get("Content-Length"), `${contentLength}`, name);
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

it("a prepared responder captures its body and metadata once and keeps HEAD and revalidation body-free", async () => {
  let bodyReads = 0;
  const body = TEXT_ENCODER.encode("Rémi 👋");
  const document: MachineDocument = {
    kind: "robots",
    outcome: "ok",
    get body() {
      bodyReads++;
      return body;
    },
    etag: ETAG,
    contentLocation: ROBOTS_URL,
  };
  const respond = machineDocumentResponse(document);
  assert.strictEqual(bodyReads, 1, "the encoded body and its length are captured together");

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
  assert.strictEqual(notModified.headers.get("Content-Signal"), CONTENT_SIGNAL);
  assert.isNull(notModified.headers.get("Content-Type"));
  assert.isNull(notModified.headers.get("Content-Length"));
  assert.strictEqual(bodyReads, 1, "HEAD and 304 responses do not reread the body");

  const changed = respond(new Request(ROBOTS_URL, { headers: { "If-None-Match": '"outdated"' } }));
  assert.strictEqual(changed.status, 200);
  assert.strictEqual(changed.headers.get("Content-Length"), `${body.byteLength}`);
  assert.strictEqual(await changed.text(), "Rémi 👋");
  assert.strictEqual(bodyReads, 1, "GET responses reuse the captured body");
});

it("revalidation compares complete entity tags, including quoted commas", async () => {
  const etag = '"hash,with,commas"';
  const respond = machineDocumentResponse({ kind: "robots", outcome: "ok", ...encoded("robots"), etag, contentLocation: ROBOTS_URL });

  for (const method of ["GET", "HEAD"] as const) {
    for (const ifNoneMatch of [etag, `W/${etag}`, `"outdated", ${etag}`, "*"]) {
      const response = respond(new Request(ROBOTS_URL, { method, headers: { "If-None-Match": ifNoneMatch } }));
      assert.strictEqual(response.status, 304, `${method} ${ifNoneMatch}`);
      assert.strictEqual(response.headers.get("ETag"), etag);
      assert.strictEqual(await response.text(), "");
    }
  }

  for (const ifNoneMatch of ['"outdated"', '"unterminated, "hash,with,commas"']) {
    const response = respond(new Request(ROBOTS_URL, { headers: { "If-None-Match": ifNoneMatch } }));
    assert.strictEqual(response.status, 200, ifNoneMatch);
    assert.strictEqual(await response.text(), "robots");
  }
});
