import { assert, it } from "@effect/vitest";
import { Route as RobotsTxtRoute } from "@/routes/robots[.]txt";
import { Route as SitemapXmlRoute } from "@/routes/sitemap[.]xml";
import { Route as LlmsTxtRoute } from "@/routes/llms[.]txt";
import { machineDocumentRouteHandlers } from "@/testing/machine-document-route";
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";

const DISCOVERY_ROUTES = [
  { handlers: machineDocumentRouteHandlers(RobotsTxtRoute), url: ROBOTS_URL, language: null },
  { handlers: machineDocumentRouteHandlers(SitemapXmlRoute), url: SITEMAP_URL, language: null },
  { handlers: machineDocumentRouteHandlers(LlmsTxtRoute), url: AI_INDEX.url, language: "en" },
] as const;
const { GET: llmsTxtHandler } = DISCOVERY_ROUTES[2].handlers;

it("discovery routes serve and revalidate GET and HEAD documents", async () => {
  for (const { handlers, url, language } of DISCOVERY_ROUTES) {
    for (const method of ["GET", "HEAD"] as const) {
      const response = await handlers[method]({ request: new Request(url, { method }) });

      assert.strictEqual(response.status, 200, `${method} ${url}`);
      assert.strictEqual(response.headers.get("Content-Location"), url, `${method} ${url}`);
      assert.strictEqual(response.headers.get("Content-Language"), language, `${method} ${url}`);
      assert.isNull(response.headers.get("Vary"), `${method} ${url}`);
      const etag = response.headers.get("ETag");
      assert.match(etag ?? "", /^"[a-f0-9]{64}"$/, `${method} ${url}`);
      if (method === "HEAD") assert.isNull(response.body, url);

      const notModified = await handlers[method]({
        request: new Request(url, { method, headers: { "If-None-Match": etag ?? "" } }),
      });
      assert.strictEqual(notModified.status, 304, `${method} ${url} revalidation`);
      assert.strictEqual(notModified.headers.get("ETag"), etag, `${method} ${url} revalidation`);
      assert.isNull(notModified.body, `${method} ${url} revalidation`);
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
