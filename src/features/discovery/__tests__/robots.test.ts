import { assert, it } from "@effect/vitest";
import { isCrawlablePath, ROBOTS_TXT } from "../robots";

it("robots.txt allows content, disallows API endpoints, and advertises the sitemap", async () => {
  const robots = ROBOTS_TXT;
  assert.include(robots, "User-agent: *");
  assert.include(robots, "Allow: /");
  // The slash-delimited API mount matches the actual TanStack routes without blocking /api-like slugs.
  const directives = robots.split("\n");
  assert.include(directives, "Disallow: /api/");
  assert.notInclude(directives, "Disallow: /api");
  // The only disallowed prefix, read back from the document itself
  assert.deepStrictEqual(
    directives.filter((line) => line.startsWith("Disallow: ")),
    ["Disallow: /api/"]
  );
  const disallowedPrefixes = directives.filter((line) => line.startsWith("Disallow: ")).map((line) => line.slice("Disallow: ".length));
  const isDisallowed = (path: string) => disallowedPrefixes.some((prefix) => path.startsWith(prefix));
  for (const path of ["/api/", "/api/captcha", "/api/rpc/captcha", "/api/rpc/contact-me", "/api/rpc/data"]) {
    assert.isTrue(isDisallowed(path), `${path} must be excluded from crawling`);
    assert.isFalse(isCrawlablePath(path), `${path} must fail shared crawlability policy`);
  }
  for (const path of ["/api", "/api-portfolio", "/api.md", "/api.captcha", "/api.rpc.data-export"]) {
    assert.isFalse(isDisallowed(path), `${path} is a public slug, not an API endpoint`);
    assert.isTrue(isCrawlablePath(path), `${path} must pass shared crawlability policy`);
  }
  assert.include(robots, "Sitemap: https://www.remiforge.dev/sitemap.xml");
  // Permissive content reuse signal.
  assert.include(robots, "Content-Signal: search=yes, ai-input=yes, ai-train=yes");
  // Absolute discovery links remain actionable without resolving them against the request origin
  assert.include(robots, "# AI discovery: https://www.remiforge.dev/llms.txt");
  // Willing search and AI crawlers are not arbitrarily throttled by a non-standard delay.
  assert.notInclude(robots, "Crawl-delay");
  const userAgents = robots.match(/^User-agent: .*/gm) ?? [];
  assert.deepStrictEqual(userAgents, ["User-agent: *"]);
  assert.strictEqual((robots.match(/^Content-Signal: /gm) ?? []).length, userAgents.length);
  assert.strictEqual((robots.match(/^# [^\n]*\nUser-agent: /gm) ?? []).length, userAgents.length);
  assert.strictEqual((robots.match(/\n\n# /g) ?? []).length, userAgents.length);
  assert.isTrue(
    robots.endsWith("Sitemap: https://www.remiforge.dev/sitemap.xml\n"),
    "the sitemap directive is the document's last line and the file ends terminated"
  );
});
