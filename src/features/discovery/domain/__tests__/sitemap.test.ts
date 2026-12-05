import { assert, it } from "@effect/vitest";
import { STATIC_PAGE_PATHS } from "@/domain/pages";
import { buildSitemapXml } from "../sitemap";
import { isCrawlablePath } from "../robots";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { experienceHead } from "@/features/document-head/domain/page-head";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { buildExperienceTwin } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/twins";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

it("sitemap leads with the homepage and includes one negotiated canonical per static page", () => {
  const xml = buildSitemapXml([sampleExperience]);
  assert.notInclude(xml, "<lastmod>");
  assert.isTrue(xml.indexOf("<loc>https://www.remiforge.dev/</loc>") < xml.indexOf("<loc>https://www.remiforge.dev/sample-role</loc>"));

  for (const path of STATIC_PAGE_PATHS) {
    const location = `<loc>https://www.remiforge.dev${path}</loc>`;
    assert.strictEqual(xml.split(location).length - 1, 1, `${path} must appear exactly once`);
  }
  assert.include(xml, "<loc>https://www.remiforge.dev/</loc>");
  assert.notInclude(xml, "<loc>https://www.remiforge.dev</loc>");
  assert.notInclude(xml, "?lang=");
  assert.notInclude(xml, ".md</loc>");
});

it("sitemap never advertises a crawl-disallowed URL", () => {
  const xml = buildSitemapXml([sampleExperience]);
  const paths = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => new URL(match[1]!).pathname);

  assert.isNotEmpty(paths);
  for (const path of paths) {
    assert.isTrue(isCrawlablePath(path), `${path} is disallowed by robots.txt`);
  }

  for (const disallowed of ["/api/", "/api/captcha", "/api/rpc/data"]) {
    assert.isFalse(isCrawlablePath(disallowed), `${disallowed} must fail shared crawlability policy`);
  }
  for (const publicPath of ["/api", "/api-portfolio", "/api.md"]) {
    assert.isTrue(isCrawlablePath(publicPath), `${publicPath} is a public slug, not an API endpoint`);
  }
});

it("sitemap lists all experience screenshots and omits social-only page images", () => {
  const xml = buildSitemapXml([sampleExperience]);

  assert.include(xml, 'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
  for (const suffix of ["a", "b", "c"]) {
    assert.include(xml, `<image:loc>https://www.remiforge.dev/images/01-${suffix}.webp</image:loc>`);
  }
  assert.notInclude(xml, "opengraph-image.jpg");
  assert.strictEqual((xml.match(/<image:image>/g) ?? []).length, 3);
});

it("sitemap encodes experience paths the same way canonical pages and twins do", () => {
  const cases = [
    { slug: `danger<&>"'`, raw: "<loc>https://www.remiforge.dev/danger<&>" },
    { slug: "role (senior) & more", raw: "role%20(senior)" },
  ] as const;

  for (const { slug, raw } of cases) {
    const experience = { ...sampleExperience, slug };
    const head = experienceHead({ experience, ...SOURCE_LOCALIZER });
    const canonical = head.links.find(({ rel }) => rel === "canonical")?.href;
    const twin = twinDocument(buildExperienceTwin(experiencePageIdentity(experience, SOURCE_LOCALIZER)));
    const xml = buildSitemapXml([experience]);

    assert.isDefined(canonical, slug);
    assert.include(twin, `canonical: ${JSON.stringify(canonical)}`, slug);
    assert.include(xml, `<loc>${canonical.replaceAll("&", "&amp;").replaceAll("'", "&apos;")}</loc>`, slug);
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
