import { assert, it } from "@effect/vitest";
import { buildSitemapXml, SITEMAP_UNAVAILABLE_XML } from "../sitemap";
import { discoveryCatalog } from "../catalog";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { countPropertyReads } from "@/testing/property-reads";
import { experiencePageAddress } from "@/domain/experience-address";

it("the catalog defers screenshot projection until the sitemap needs it", () => {
  let imageReads = 0;
  const experience = countPropertyReads(sampleExperience, ["imageName"], () => {
    imageReads++;
  });
  const catalog = discoveryCatalog([experience]);

  assert.strictEqual(imageReads, 0);
  const xml = buildSitemapXml(catalog);

  assert.strictEqual(imageReads, 1);
  assert.include(xml, `<image:loc>https://www.remiforge.dev/images/${sampleExperience.imageName}-a.webp</image:loc>`);
});

it("sitemap shares canonical path encoding and never leaks raw XML syntax", () => {
  const cases = [
    { slug: `danger<&>"'`, raw: "<loc>https://www.remiforge.dev/danger<&>" },
    { slug: "role (senior) & more", raw: "role%20(senior)" },
  ] as const;

  for (const { slug, raw } of cases) {
    const xml = buildSitemapXml(discoveryCatalog([{ ...sampleExperience, slug }]));
    const { canonical } = experiencePageAddress(slug);

    assert.include(xml, `<loc>${canonical}</loc>`, slug);
    assert.notInclude(xml, raw, slug);
  }
});

it("sitemap escapes XML markup and percent-encodes raw URL controls", () => {
  const canonical = `https://www.remiforge.dev/\0\n\uD800<unsafe>&"'`;
  const xml = buildSitemapXml({
    ...discoveryCatalog([]),
    pages: [{ canonical, twinUrl: canonical, title: "Unsafe", summary: "Unsafe" }],
  });

  assert.include(xml, `<loc>https://www.remiforge.dev/%00%0A\uFFFD&lt;unsafe&gt;&amp;"'</loc>`);
});

it("the unavailable sitemap is the same empty document as an empty catalog", () => {
  assert.strictEqual(SITEMAP_UNAVAILABLE_XML, buildSitemapXml({ ...discoveryCatalog([]), pages: [], documents: [] }));
});
