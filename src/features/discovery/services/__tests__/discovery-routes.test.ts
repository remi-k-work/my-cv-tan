import { assert, it } from "@effect/vitest";
import { Route as RobotsTxtRoute } from "@/routes/robots[.]txt";
import { Route as SitemapXmlRoute } from "@/routes/sitemap[.]xml";
import { Route as LlmsTxtRoute } from "@/routes/llms[.]txt";
import { machineDocumentRouteHandler } from "@/testing/machine-document-route";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { CONTENT_SIGNAL } from "@/features/discovery/domain/crawl-policy";
import { HOME_URL } from "@/domain/site";

const llmsTxtHandler = machineDocumentRouteHandler(LlmsTxtRoute);

const DISCOVERY_ROUTES = [
  {
    handler: machineDocumentRouteHandler(RobotsTxtRoute),
    url: ROBOTS_URL,
    language: null,
    markers: ["User-agent: *\nAllow: /\nDisallow: /api/\n", `Content-Signal: ${CONTENT_SIGNAL}`, `# AI index: ${AI_INDEX.url}`, `Sitemap: ${SITEMAP_URL}`],
  },
  {
    handler: machineDocumentRouteHandler(SitemapXmlRoute),
    url: SITEMAP_URL,
    language: null,
    markers: ["<urlset", `<loc>${HOME_URL}</loc>`],
  },
  {
    handler: llmsTxtHandler,
    url: AI_INDEX.url,
    language: "en",
    markers: ["# Remi Forge", "index.md", "education.md", "contact.md"],
  },
] as const;

it("discovery routes bind their public addresses to the intended documents", async () => {
  for (const { handler, url, language, markers } of DISCOVERY_ROUTES) {
    const response = await handler({ request: new Request(url) });
    const body = await response.text();

    assert.strictEqual(response.status, 200, url);
    assert.strictEqual(response.headers.get("Content-Location"), url);
    assert.strictEqual(response.headers.get("Content-Length"), `${new TextEncoder().encode(body).byteLength}`, url);
    assert.strictEqual(response.headers.get("Content-Language"), language, url);
    assert.isNull(response.headers.get("Vary"), url);
    for (const marker of markers) assert.include(body, marker, url);
  }
});

it("every Discovery document supports HEAD and revalidation without a response body", async () => {
  for (const { handler, url } of DISCOVERY_ROUTES) {
    const initial = await handler({ request: new Request(url) });
    const etag = initial.headers.get("ETag");

    if (etag === null) throw new Error(`${url} must publish an ETag`);
    assert.match(etag, /^"[a-f0-9]{64}"$/, url);

    const head = await handler({ request: new Request(url, { method: "HEAD" }) });
    assert.strictEqual(head.status, 200, url);
    assert.strictEqual(head.headers.get("ETag"), etag, url);
    assert.strictEqual(head.headers.get("Content-Location"), url, url);
    assert.strictEqual(await head.text(), "", url);

    const revalidated = await handler({ request: new Request(url, { headers: { "If-None-Match": etag } }) });
    assert.strictEqual(revalidated.status, 304, url);
    assert.strictEqual(revalidated.headers.get("ETag"), etag, url);
    assert.strictEqual(await revalidated.text(), "", url);
  }
});

it("the AI index answers every request with the same English document", async () => {
  const english = await llmsTxtHandler({ request: new Request(AI_INDEX.url) });
  const negotiated = await llmsTxtHandler({ request: new Request(AI_INDEX.url, { headers: { "Accept-Language": "pl" } }) });
  const pinned = await llmsTxtHandler({ request: new Request(`${AI_INDEX.url}?lang=pl`) });

  const englishBody = await english.text();
  assert.strictEqual(await negotiated.text(), englishBody);
  assert.strictEqual(await pinned.text(), englishBody);
});
