import { assert, it } from "@effect/vitest";
import { vi } from "vite-plus/test";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { samplePortfolio } from "@/testing/fixtures";
import { discoveryCatalog } from "../catalog";

vi.mock("@/domain/downloads", () => ({
  DOWNLOADABLE_DOCUMENTS: [
    { label: "Public CV", path: "/public-cv.pdf" },
    { label: "Internal CV", path: "/api/internal-cv.pdf" },
  ],
}));

it("the catalog advertises only downloadable documents allowed by the Crawl policy", () => {
  assert.deepStrictEqual(discoveryCatalog([]).documents, [{ canonical: "https://www.remiforge.dev/public-cv.pdf", label: "Public CV" }]);
});

it("the catalog dedupes Experience addresses before projecting discarded entries", () => {
  let discardedProjectionReads = 0;
  const duplicate = {
    ...samplePortfolio,
    get txt() {
      discardedProjectionReads++;
      return samplePortfolio.txt;
    },
    get imageName() {
      discardedProjectionReads++;
      return "ignored-duplicate";
    },
  };
  const catalog = discoveryCatalog([samplePortfolio, { ...samplePortfolio, slug: "translated-only" }, duplicate, { ...samplePortfolio, slug: "education" }]);

  assert.deepStrictEqual(
    catalog.experiences.map(({ canonical }) => canonical),
    [experiencePageAddress(samplePortfolio.slug).canonical, experiencePageAddress("translated-only").canonical]
  );
  assert.strictEqual(discardedProjectionReads, 0, "an address collision is rejected before its listing is projected");
  assert.strictEqual(catalog.experiencesBySlug.get(samplePortfolio.slug)?.experience, samplePortfolio, "the slug index retains the accepted source record");
  assert.isFalse(catalog.experiencesBySlug.has("education"));
  assert.isTrue(catalog.pages.some(({ canonical }) => canonical === staticPageAddress("/education").canonical));
});

it("the catalog reserves fixed HTML, Twin, Discovery document, download and legacy redirect addresses", () => {
  const collisions = ["education", "index.md", "robots.txt", "sitemap.xml", "llms.txt", "public-cv.pdf", "exp"].map((slug) => ({
    ...samplePortfolio,
    slug,
  }));
  const catalog = discoveryCatalog(collisions);

  assert.deepStrictEqual(catalog.experiences, []);
  assert.strictEqual(catalog.experiencesBySlug.size, 0);
});

it("the catalog rejects an Experience canonical that collides with another Experience Twin", () => {
  const catalog = discoveryCatalog([
    { ...samplePortfolio, slug: "project" },
    { ...samplePortfolio, slug: "project.md" },
  ]);

  assert.deepStrictEqual(
    catalog.experiences.map(({ experience }) => experience.slug),
    ["project"]
  );
  assert.isFalse(catalog.experiencesBySlug.has("project.md"));
});
