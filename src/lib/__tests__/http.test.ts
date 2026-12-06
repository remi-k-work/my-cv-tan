import { assert, it } from "@effect/vitest";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { CONTENT_SIGNAL, INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/constants";
import { HOME_URL } from "@/domain/site";
import { machineDocumentResponse } from "../http/machine-documents";

import type { MachineDocument } from "../http/machine-documents";

const CACHEABLE = "public, max-age=3600, stale-while-revalidate=86400";
const cases: ReadonlyArray<{
  readonly document: MachineDocument;
  readonly status: number;
  readonly type: string;
  readonly cache: string;
  readonly robots: string;
  readonly retryAfter?: string;
}> = [
  {
    document: { kind: "twin", outcome: "ok", body: "home", canonical: HOME_URL, contentLocation: "https://www.remiforge.dev/index.md" },
    status: 200,
    type: "text/markdown; charset=utf-8",
    cache: CACHEABLE,
    robots: INDEXABLE_ROBOTS,
  },
  {
    document: { kind: "twin", outcome: "notFound", body: "missing" },
    status: 404,
    type: "text/markdown; charset=utf-8",
    cache: "no-store",
    robots: NOINDEX_FOLLOW,
  },
  {
    document: { kind: "twin", outcome: "unavailable", body: "unavailable" },
    status: 503,
    type: "text/markdown; charset=utf-8",
    cache: "no-store",
    robots: NOINDEX_FOLLOW,
    retryAfter: "300",
  },
  {
    document: { kind: "aiIndex", outcome: "ok", body: "index", contentLocation: AI_INDEX.url },
    status: 200,
    type: "text/plain; charset=utf-8",
    cache: CACHEABLE,
    robots: NOINDEX_FOLLOW,
  },
  {
    document: { kind: "aiIndex", outcome: "unavailable", body: "unavailable", contentLocation: AI_INDEX.url },
    status: 503,
    type: "text/plain; charset=utf-8",
    cache: "no-store",
    robots: NOINDEX_FOLLOW,
    retryAfter: "300",
  },
  {
    document: { kind: "robots", outcome: "ok", body: "robots", contentLocation: ROBOTS_URL },
    status: 200,
    type: "text/plain; charset=utf-8",
    cache: CACHEABLE,
    robots: NOINDEX_FOLLOW,
  },
  {
    document: { kind: "sitemap", outcome: "ok", body: "sitemap", contentLocation: SITEMAP_URL },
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
  for (const { document, status, type, cache, robots, retryAfter } of cases) {
    const response = machineDocumentResponse(document);
    const name = `${document.kind}/${document.outcome}`;

    assert.strictEqual(response.status, status, name);
    assert.strictEqual(response.headers.get("Content-Type"), type, name);
    assert.strictEqual(response.headers.get("Content-Language"), "en", name);
    assert.strictEqual(response.headers.get("Content-Signal"), CONTENT_SIGNAL, name);
    assert.strictEqual(response.headers.get("X-Content-Type-Options"), "nosniff", name);
    assert.strictEqual(response.headers.get("Cache-Control"), cache, name);
    assert.strictEqual(response.headers.get("X-Robots-Tag"), robots, name);
    assert.strictEqual(response.headers.get("Retry-After"), retryAfter ?? null, name);
    assert.strictEqual(response.headers.get("Content-Location"), document.contentLocation ?? null, name);
    assert.isNull(response.headers.get("Vary"), name);
    assert.strictEqual(await response.text(), document.body, name);

    const links = response.headers.get("Link") ?? "";
    if (document.kind === "aiIndex") {
      assert.isNull(response.headers.get("Link"), "the AI index must not link to itself");
    } else {
      assert.include(links, AI_INDEX.url, name);
    }
    if (document.kind === "twin" && document.outcome === "ok") assert.include(links, `<${document.canonical}>; rel="canonical"`);
  }
});
