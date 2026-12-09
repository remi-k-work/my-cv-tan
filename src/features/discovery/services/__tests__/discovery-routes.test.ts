import { assert, it } from "@effect/vitest";
import { Route as RobotsTxtRoute } from "@/routes/robots[.]txt";
import { Route as SitemapXmlRoute } from "@/routes/sitemap[.]xml";
import { Route as LlmsTxtRoute } from "@/routes/llms[.]txt";
import { machineDocumentRouteHandler } from "@/testing/machine-document-route";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { CONTENT_SIGNAL } from "@/features/discovery/domain/crawl-policy";
import { HOME_URL } from "@/domain/site";

const robotsTxtHandler = machineDocumentRouteHandler(RobotsTxtRoute);
const sitemapXmlHandler = machineDocumentRouteHandler(SitemapXmlRoute);
const llmsTxtHandler = machineDocumentRouteHandler(LlmsTxtRoute);

it("discovery routes bind their public addresses to the intended documents", async () => {
  const routes = [
    {
      handler: robotsTxtHandler,
      url: ROBOTS_URL,
      markers: ["User-agent: *\nAllow: /\nDisallow: /api/\n", `Content-Signal: ${CONTENT_SIGNAL}`, `# AI index: ${AI_INDEX.url}`, `Sitemap: ${SITEMAP_URL}`],
    },
    { handler: sitemapXmlHandler, url: SITEMAP_URL, markers: ["<urlset", `<loc>${HOME_URL}</loc>`] },
    { handler: llmsTxtHandler, url: AI_INDEX.url, markers: ["# Remi Forge", "index.md", "education.md", "contact.md"] },
  ] as const;

  for (const { handler, url, markers } of routes) {
    const response = await handler({ request: new Request(url) });
    const body = await response.text();

    assert.strictEqual(response.status, 200, url);
    assert.strictEqual(response.headers.get("Content-Location"), url);
    assert.strictEqual(response.headers.get("Content-Language"), "en", url);
    assert.isNull(response.headers.get("Vary"), url);
    for (const marker of markers) assert.include(body, marker, url);
  }
});

it("cacheable documents emit strong ETags and answer conditional requests without a body", async () => {
  const initial = await robotsTxtHandler({ request: new Request(ROBOTS_URL) });
  const etag = initial.headers.get("ETag");

  if (etag === null) throw new Error("A cacheable document must publish an ETag");
  assert.match(etag, /^"[a-f0-9]{64}"$/);

  const revalidated = await robotsTxtHandler({ request: new Request(ROBOTS_URL, { headers: { "If-None-Match": `"outdated", W/${etag}` } }) });
  assert.strictEqual(revalidated.status, 304);
  assert.strictEqual(revalidated.headers.get("ETag"), etag);
  assert.strictEqual(revalidated.headers.get("Cache-Control"), initial.headers.get("Cache-Control"));
  assert.strictEqual(await revalidated.text(), "");

  const changed = await robotsTxtHandler({ request: new Request(ROBOTS_URL, { headers: { "If-None-Match": '"outdated"' } }) });
  assert.strictEqual(changed.status, 200);
  assert.strictEqual(changed.headers.get("ETag"), etag);
});

it("the AI index answers every request with the same English document", async () => {
  // The discovery index is a unilingual English document and ignores both query overrides and headers.
  const english = await llmsTxtHandler({ request: new Request(AI_INDEX.url) });
  const negotiated = await llmsTxtHandler({ request: new Request(AI_INDEX.url, { headers: { "Accept-Language": "pl" } }) });
  const pinned = await llmsTxtHandler({ request: new Request(`${AI_INDEX.url}?lang=pl`) });

  const englishBody = await english.text();
  assert.strictEqual(await negotiated.text(), englishBody);
  assert.strictEqual(await pinned.text(), englishBody);
});
