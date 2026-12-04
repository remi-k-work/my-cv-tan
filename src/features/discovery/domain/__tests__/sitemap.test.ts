import { Record } from "effect";
import { assert, it } from "@effect/vitest";
import { STATIC_PAGES } from "@/domain/pages";
import { GLOBAL_SOCIAL_IMAGE } from "@/domain/site";
import { buildSitemapXml } from "../sitemap";
import { isCrawlablePath } from "../robots";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { experienceHead } from "@/features/document-head/domain/page-head";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { buildExperienceTwin } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/twins";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

it("sitemap omits fabricated last-modification dates and leads with the canonical homepage", () => {
  const xml = buildSitemapXml([sampleExperience]);
  assert.include(xml, "https://www.remiforge.dev/sample-role");
  assert.notInclude(xml, "<lastmod>");
  // Canonical homepage leads the sitemap document.
  assert.isTrue(xml.indexOf("<loc>https://www.remiforge.dev/</loc>") < xml.indexOf("<loc>https://www.remiforge.dev/sample-role</loc>"));
});

it("sitemap includes one negotiated canonical per static page and no language-specific duplicates", () => {
  const xml = buildSitemapXml([]);

  for (const path of Record.keys(STATIC_PAGES)) {
    const location = `<loc>https://www.remiforge.dev${path}</loc>`;
    assert.strictEqual(xml.split(location).length - 1, 1, `${path} must appear exactly once`);
  }
  // The homepage canonical carries its trailing slash exactly; a bare host would be a second spelling
  assert.include(xml, "<loc>https://www.remiforge.dev/</loc>");
  assert.notInclude(xml, "<loc>https://www.remiforge.dev</loc>");
  // HTML locales share one negotiated canonical; query variants and Twins stay out.
  assert.notInclude(xml, "?lang=");
  assert.notInclude(xml, ".md</loc>");
});

it("sitemap publishes the verified global social image for every static page without deprecated tags", () => {
  const xml = buildSitemapXml([]);

  for (const path of Record.keys(STATIC_PAGES)) {
    const entry = xml.split(`<loc>https://www.remiforge.dev${path}</loc>`)[1]?.split("</url>")[0] ?? "";
    assert.include(entry, `<image:loc>${GLOBAL_SOCIAL_IMAGE.src}</image:loc>`, `${path} image`);
  }

  assert.strictEqual((xml.match(/<image:image>/g) ?? []).length, Record.keys(STATIC_PAGES).length);
  assert.notInclude(xml, "<image:title>");
});

it("sitemap never advertises a crawl-disallowed URL", () => {
  const xml = buildSitemapXml([sampleExperience]);
  const paths = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => new URL(match[1]!).pathname);

  assert.isNotEmpty(paths);
  // Both crawl surfaces read one policy: a future disallowed page cannot slip into the sitemap unnoticed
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

it("sitemap publishes every required experience screenshot", () => {
  const xml = buildSitemapXml([sampleExperience]);

  assert.include(xml, 'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
  assert.include(xml, "<image:loc>https://www.remiforge.dev/images/01-a.webp</image:loc>");
  // One page-specific screenshot in addition to each static page's global share image
  assert.strictEqual((xml.match(/<image:image>/g) ?? []).length, Record.keys(STATIC_PAGES).length + 1);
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
    // Read the canonical from the HTML head, then require the Twin and sitemap to publish that same
    // URL through their own YAML and XML boundaries instead of restating a fixture-derived URL.
    assert.include(twin, `canonical: ${JSON.stringify(canonical)}`, slug);
    assert.include(xml, `<loc>${canonical.replaceAll("&", "&amp;").replaceAll("'", "&apos;")}</loc>`, slug);
    assert.notInclude(xml, raw, slug);
  }
});

it("sitemap dedupes locations against itself and the static pages, preserving caller order", () => {
  const translatedOnly = { ...sampleExperience, slug: "translated-only" };
  const ordered = buildSitemapXml([sampleExperience, translatedOnly]);

  assert.strictEqual((ordered.match(/<loc>https:\/\/www\.remiforge\.dev\/sample-role<\/loc>/g) ?? []).length, 1);
  // Preserves insertion order during deduplication.
  assert.isTrue(ordered.indexOf("<loc>https://www.remiforge.dev/translated-only</loc>") > ordered.indexOf("<loc>https://www.remiforge.dev/sample-role</loc>"));

  const colliding = buildSitemapXml([sampleExperience, sampleExperience, { ...sampleExperience, slug: "education" }]);

  assert.strictEqual((colliding.match(/<loc>https:\/\/www\.remiforge\.dev\/sample-role<\/loc>/g) ?? []).length, 1);
  // Dedupes against static paths.
  assert.strictEqual((colliding.match(/<loc>https:\/\/www\.remiforge\.dev\/education<\/loc>/g) ?? []).length, 1);
});
