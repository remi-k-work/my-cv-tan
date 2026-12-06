import { assert, it } from "@effect/vitest";
import { isCrawlablePath } from "../crawl-policy";

it("crawl policy disallows only the API route prefix, not similarly named public slugs", () => {
  for (const disallowed of ["/api/", "/api/captcha", "/api/rpc/data"]) {
    assert.isFalse(isCrawlablePath(disallowed), `${disallowed} must fail shared crawlability policy`);
  }
  for (const publicPath of ["/api", "/api-portfolio", "/api.md"]) {
    assert.isTrue(isCrawlablePath(publicPath), `${publicPath} is a public slug, not an API endpoint`);
  }
});
