import { assert, it } from "@effect/vitest";
import { CRAWL_ALLOW, CRAWL_DISALLOW, ROBOTS_TXT, isCrawlableAddress, isCrawlablePath } from "../crawl-policy";
import { discoveryCatalog } from "../catalog";
import { buildSitemapXml } from "../sitemap";
import { buildAiIndex } from "../ai-index";
import { experiencePageAddress } from "@/domain/experience-address";
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";
import { staticPageAddress } from "@/domain/pages";
import { sampleEmployment } from "@/testing/fixtures";
import { countPropertyReads } from "@/testing/property-reads";

it("the Crawl policy owns what robots.txt disallows and what a Discovery document may advertise", () => {
  assert.include(ROBOTS_TXT, `Allow: ${CRAWL_ALLOW}`);
  assert.include(ROBOTS_TXT, `Sitemap: ${SITEMAP_URL}`);
  assert.include(ROBOTS_TXT, `# AI index: ${AI_INDEX.url}`);
  // The fixture is a disallowed path so the predicate's whole job is under test, not a public path it would keep anyway
  for (const prefix of CRAWL_DISALLOW) {
    assert.include(ROBOTS_TXT, `Disallow: ${prefix}`, prefix);
    assert.isFalse(isCrawlablePath(`${prefix}rpc/data`), prefix);
  }
  for (const path of [
    "/api%2Frpc/data",
    "/api%2frpc/data",
    "/./api/rpc/data",
    "/%2e/api/rpc/data",
    "/api/../api/rpc/data",
    "/%2e%2e/api/rpc/data",
    "//api/rpc/data",
    "/\\api/rpc/data",
  ]) {
    assert.isFalse(isCrawlablePath(path), path);
  }
  assert.isTrue(isCrawlablePath("/api%252Frpc/data"), "one decoding pass leaves a double-encoded separator literal");
  assert.isTrue(isCrawlablePath("/%252e%252e/education"), "URL normalization does not decode a double-encoded dot segment");
  assert.isTrue(isCrawlablePath("/api%2F..%2Feducation"), "normalization removes a disallowed segment that dot segments traverse out of");
  assert.isTrue(isCrawlablePath("/api"), "the disallow rule owns the slash-delimited API namespace, not its prefix");
  assert.isTrue(isCrawlablePath("/api%2"), "a malformed escape stays a literal public path");
  assert.isTrue(isCrawlablePath("/education"));
});

it("a Discovery page is crawlable only when both its HTML and Twin addresses are allowed", () => {
  const address = staticPageAddress("/contact");

  assert.isTrue(isCrawlableAddress(address));
  assert.isFalse(isCrawlableAddress({ ...address, path: "/api/contact" }));
  assert.isFalse(isCrawlableAddress({ ...address, twinPath: "/api/contact.md" }));
  assert.isFalse(isCrawlableAddress({ ...address, twinPath: "/api%2Fcontact.md" }));
});

it("Discovery rejects encoded and normalized disallowed Experiences before projecting their content", () => {
  for (const slug of ["api/rpc/data", "./api/rpc/data"]) {
    let projectionReads = 0;
    const disallowed = countPropertyReads({ ...sampleEmployment, slug }, ["txt", "imageName"], () => {
      projectionReads++;
    });
    const catalog = discoveryCatalog([disallowed]);
    const { canonical, twinUrl } = experiencePageAddress(slug);

    assert.isEmpty(catalog.experiences, slug);
    assert.strictEqual(projectionReads, 0, slug);
    assert.notInclude(buildSitemapXml(catalog), canonical, slug);
    assert.notInclude(buildAiIndex(catalog), twinUrl, slug);
  }
});
