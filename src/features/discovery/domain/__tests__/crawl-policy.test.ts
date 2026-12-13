import { assert, it } from "@effect/vitest";
import { CRAWL_ALLOW, CRAWL_DISALLOW, isCrawlablePath } from "../crawl-policy";
import { ROBOTS_TXT } from "../robots";
import { discoveryCatalog } from "../catalog";
import { buildSitemapXml } from "../sitemap";
import { buildAiIndex } from "../ai-index";
import { experiencePageAddress } from "@/domain/experience-address";
import { sampleEmployment } from "@/testing/fixtures";

it("the Crawl policy owns what robots.txt disallows and what a Discovery document may advertise", () => {
  assert.include(ROBOTS_TXT, `Allow: ${CRAWL_ALLOW}`);
  // The fixture is a disallowed path so the predicate's whole job is under test, not a public path it would keep anyway
  for (const prefix of CRAWL_DISALLOW) {
    assert.include(ROBOTS_TXT, `Disallow: ${prefix}`, prefix);
    assert.isFalse(isCrawlablePath(`${prefix}rpc/data`), prefix);
  }
  assert.isFalse(isCrawlablePath("/api%2Frpc/data"));
  assert.isFalse(isCrawlablePath("/api%2frpc/data"));
  assert.isTrue(isCrawlablePath("/api%252Frpc/data"), "one decoding pass leaves a double-encoded separator literal");
  assert.isTrue(isCrawlablePath("/api"), "the disallow rule owns the slash-delimited API namespace, not its prefix");
  assert.isTrue(isCrawlablePath("/api%2"), "a malformed escape stays a literal public path");
  assert.isTrue(isCrawlablePath("/education"));
});

it("Discovery rejects an encoded disallowed Experience before projecting its content", () => {
  let projectionReads = 0;
  const disallowed = {
    ...sampleEmployment,
    slug: "api/rpc/data",
    get txt() {
      projectionReads++;
      return sampleEmployment.txt;
    },
    get imageName() {
      projectionReads++;
      return sampleEmployment.imageName;
    },
  };
  const catalog = discoveryCatalog([disallowed]);
  const { canonical, twinUrl } = experiencePageAddress(disallowed.slug);

  assert.isEmpty(catalog.experiences);
  assert.strictEqual(projectionReads, 0);
  assert.notInclude(buildSitemapXml(catalog), canonical);
  assert.notInclude(buildAiIndex(catalog), twinUrl);
});
