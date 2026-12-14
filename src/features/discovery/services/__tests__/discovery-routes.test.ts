import { assert, it } from "@effect/vitest";
import { Route as RobotsTxtRoute } from "@/routes/robots[.]txt";
import { Route as SitemapXmlRoute } from "@/routes/sitemap[.]xml";
import { Route as LlmsTxtRoute } from "@/routes/llms[.]txt";
import { machineDocumentRouteHandler } from "@/testing/machine-document-route";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";

const llmsTxtHandler = machineDocumentRouteHandler(LlmsTxtRoute);

const DISCOVERY_ROUTES = [
  {
    handler: machineDocumentRouteHandler(RobotsTxtRoute),
    url: ROBOTS_URL,
    language: null,
  },
  {
    handler: machineDocumentRouteHandler(SitemapXmlRoute),
    url: SITEMAP_URL,
    language: null,
  },
  {
    handler: llmsTxtHandler,
    url: AI_INDEX.url,
    language: "en",
  },
] as const;

it("discovery routes bind their public addresses to the intended documents", async () => {
  for (const { handler, url, language } of DISCOVERY_ROUTES) {
    const response = await handler({ request: new Request(url) });
    const body = await response.text();

    assert.strictEqual(response.status, 200, url);
    assert.strictEqual(response.headers.get("Content-Location"), url);
    assert.strictEqual(response.headers.get("Content-Length"), `${new TextEncoder().encode(body).byteLength}`, url);
    assert.strictEqual(response.headers.get("Content-Language"), language, url);
    assert.isNull(response.headers.get("Vary"), url);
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
