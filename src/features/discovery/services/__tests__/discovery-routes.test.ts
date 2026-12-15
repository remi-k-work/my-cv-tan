import { assert, it } from "@effect/vitest";
import { Route as RobotsTxtRoute } from "@/routes/robots[.]txt";
import { Route as SitemapXmlRoute } from "@/routes/sitemap[.]xml";
import { Route as LlmsTxtRoute } from "@/routes/llms[.]txt";
import { machineDocumentRouteHandlers } from "@/testing/machine-document-route";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";

const { GET: llmsTxtHandler } = machineDocumentRouteHandlers(LlmsTxtRoute);

const DISCOVERY_ROUTES = [
  { route: RobotsTxtRoute, url: ROBOTS_URL, language: null },
  { route: SitemapXmlRoute, url: SITEMAP_URL, language: null },
  { route: LlmsTxtRoute, url: AI_INDEX.url, language: "en" },
] as const;

it("discovery routes bind GET and HEAD to their public documents", async () => {
  for (const { route, url, language } of DISCOVERY_ROUTES) {
    const handlers = machineDocumentRouteHandlers(route);

    for (const method of ["GET", "HEAD"] as const) {
      const response = await handlers[method]({ request: new Request(url, { method }) });

      assert.strictEqual(response.status, 200, `${method} ${url}`);
      assert.strictEqual(response.headers.get("Content-Location"), url, `${method} ${url}`);
      assert.strictEqual(response.headers.get("Content-Language"), language, `${method} ${url}`);
      assert.isNull(response.headers.get("Vary"), `${method} ${url}`);
      if (method === "HEAD") assert.isNull(response.body, url);
    }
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
