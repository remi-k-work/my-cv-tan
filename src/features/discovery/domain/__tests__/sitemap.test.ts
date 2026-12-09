import { assert, it } from "@effect/vitest";
import { buildSitemapXml } from "../sitemap";
import { isCrawlablePath } from "../crawl-policy";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { absoluteUrl, experiencePath } from "@/domain/urls";

it("sitemap follows the crawl policy without rejecting similarly named public slugs", () => {
  for (const disallowed of ["/api/", "/api/captcha", "/api/rpc/data"]) {
    assert.isFalse(isCrawlablePath(disallowed), `${disallowed} must fail shared crawlability policy`);
  }
  for (const publicPath of ["/api", "/api-portfolio", "/api.md"]) {
    assert.isTrue(isCrawlablePath(publicPath), `${publicPath} is a public slug, not an API endpoint`);
  }

  const xml = buildSitemapXml([sampleExperience]);
  const paths = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => new URL(match[1]!).pathname);

  assert.isNotEmpty(paths);
  for (const path of paths) {
    assert.isTrue(isCrawlablePath(path), `${path} is disallowed by robots.txt`);
  }
});

it("sitemap shares canonical path encoding and never leaks raw XML syntax", () => {
  const cases = [
    { slug: `danger<&>"'`, raw: "<loc>https://www.remiforge.dev/danger<&>" },
    { slug: "role (senior) & more", raw: "role%20(senior)" },
  ] as const;

  for (const { slug, raw } of cases) {
    const xml = buildSitemapXml([{ ...sampleExperience, slug }]);
    const canonical = absoluteUrl(experiencePath(slug));

    const escaped = canonical.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
    assert.include(xml, `<loc>${escaped}</loc>`, slug);
    assert.notInclude(xml, raw, slug);
  }
});

it("sitemap dedupes locations against itself and the static pages, preserving caller order", () => {
  const translatedOnly = { ...sampleExperience, slug: "translated-only" };
  const ordered = buildSitemapXml([sampleExperience, translatedOnly]);

  assert.strictEqual((ordered.match(/<loc>https:\/\/www\.remiforge\.dev\/sample-role<\/loc>/g) ?? []).length, 1);
  assert.isTrue(ordered.indexOf("<loc>https://www.remiforge.dev/translated-only</loc>") > ordered.indexOf("<loc>https://www.remiforge.dev/sample-role</loc>"));

  const colliding = buildSitemapXml([sampleExperience, sampleExperience, { ...sampleExperience, slug: "education" }]);

  assert.strictEqual((colliding.match(/<loc>https:\/\/www\.remiforge\.dev\/sample-role<\/loc>/g) ?? []).length, 1);
  assert.strictEqual((colliding.match(/<loc>https:\/\/www\.remiforge\.dev\/education<\/loc>/g) ?? []).length, 1);
});
