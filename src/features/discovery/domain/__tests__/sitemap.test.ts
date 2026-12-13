import { assert, it } from "@effect/vitest";
import { buildSitemapXml } from "../sitemap";
import { discoveryCatalog } from "../catalog";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { experiencePageAddress } from "@/domain/experience-address";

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

it("sitemap dedupes locations against itself and the static pages without projecting discarded entries", () => {
  const translatedOnly = { ...sampleExperience, slug: "translated-only" };
  let discardedProjectionReads = 0;
  const duplicateWithOtherImages = {
    ...sampleExperience,
    get txt() {
      discardedProjectionReads++;
      return sampleExperience.txt;
    },
    get imageName() {
      discardedProjectionReads++;
      return "ignored-duplicate";
    },
  };
  const xml = buildSitemapXml(discoveryCatalog([sampleExperience, translatedOnly, duplicateWithOtherImages, { ...sampleExperience, slug: "education" }]));

  assert.strictEqual((xml.match(/<loc>https:\/\/www\.remiforge\.dev\/sample-role<\/loc>/g) ?? []).length, 1);
  assert.strictEqual(discardedProjectionReads, 0, "a canonical collision is rejected before its listing and images are projected");
  assert.notInclude(xml, "ignored-duplicate-a.webp", "the first experience wins a canonical collision, including its images");
  assert.isTrue(xml.indexOf("<loc>https://www.remiforge.dev/translated-only</loc>") > xml.indexOf("<loc>https://www.remiforge.dev/sample-role</loc>"));
  assert.strictEqual((xml.match(/<loc>https:\/\/www\.remiforge\.dev\/education<\/loc>/g) ?? []).length, 1);
});
