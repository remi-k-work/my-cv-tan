import { assert, it } from "@effect/vitest";
import { String } from "effect";
import { Xml } from "effect/encoding";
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

it("sitemap escapes markup-significant XML-valid characters and rejects XML-invalid characters", () => {
  const canonical = `https://www.remiforge.dev/cut\r<unsafe>&"'`;
  const xml = buildSitemapXml({
    ...discoveryCatalog([]),
    pages: [{ canonical, twinUrl: canonical, title: "Unsafe", summary: "Unsafe" }],
  });

  assert.include(xml, `<loc>https://www.remiforge.dev/cut&#13;&lt;unsafe&gt;&amp;"'</loc>`);

  for (const invalid of [`https://www.remiforge.dev/\0`, `https://www.remiforge.dev/\uD800`]) {
    let caught: unknown;
    try {
      buildSitemapXml({
        ...discoveryCatalog([]),
        pages: [{ canonical: invalid, twinUrl: invalid, title: "Invalid", summary: "Invalid" }],
      });
    } catch (error) {
      caught = error;
    }
    assert.isTrue(Xml.isXmlError(caught), "XML-invalid characters must throw the encoder's error");
  }
});

it("sitemap emits the declaration first and minifies the body to a single line", () => {
  const declaration = '<?xml version="1.0" encoding="UTF-8"?>';
  const urlset = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">';

  for (const xml of [SITEMAP_UNAVAILABLE_XML, buildSitemapXml(discoveryCatalog([sampleExperience]))]) {
    assert.isTrue(String.startsWith(xml, `${declaration}${urlset}`));
    assert.notInclude(xml, "\n");
    assert.notInclude(xml, "\r");
  }
});

it("the unavailable sitemap is the same empty document as an empty catalog", () => {
  assert.strictEqual(SITEMAP_UNAVAILABLE_XML, buildSitemapXml({ ...discoveryCatalog([]), pages: [], documents: [] }));
});
