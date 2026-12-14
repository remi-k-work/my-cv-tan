import { assert, it } from "@effect/vitest";
import { buildSitemapXml, SITEMAP_UNAVAILABLE_XML } from "../sitemap";
import { discoveryCatalog } from "../catalog";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { experiencePageAddress } from "@/domain/experience-address";

it("the catalog defers screenshot projection until the sitemap needs it", () => {
  let imageReads = 0;
  const experience = {
    ...sampleExperience,
    get imageName() {
      imageReads++;
      return sampleExperience.imageName;
    },
  };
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

    const escaped = canonical.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
    assert.include(xml, `<loc>${escaped}</loc>`, slug);
    assert.notInclude(xml, raw, slug);
  }
});

it("the unavailable sitemap is an empty sitemap rather than a different XML document type", () => {
  assert.match(SITEMAP_UNAVAILABLE_XML, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset /);
  assert.match(SITEMAP_UNAVAILABLE_XML, /\n<\/urlset>$/);
  assert.notInclude(SITEMAP_UNAVAILABLE_XML, "<url>");
  assert.notInclude(SITEMAP_UNAVAILABLE_XML, "<error>");
});
