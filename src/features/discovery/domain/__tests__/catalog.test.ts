import { assert, it } from "@effect/vitest";
import { vi } from "vite-plus/test";
import { buildAiIndex } from "../ai-index";
import { discoveryCatalog } from "../catalog";
import { buildSitemapXml } from "../sitemap";
import { buildHomeTwin } from "@/features/twins/domain/static-twins";
import { sampleEmployment } from "@/testing/fixtures";
import { countPropertyReads } from "@/testing/property-reads";

vi.mock("@/domain/downloads", () => ({
  DOWNLOADABLE_DOCUMENTS: [
    { label: "Public CV", path: "/public-cv.pdf" },
    { label: "Internal CV", path: "/api/internal-cv.pdf" },
    { label: "Encoded CV", path: "/Résumé & CV (2026).pdf" },
  ],
}));

it("the catalog advertises only downloadable documents allowed by the Crawl policy", () => {
  assert.deepStrictEqual(discoveryCatalog([]).documents, [
    { canonical: "https://www.remiforge.dev/public-cv.pdf", label: "Public CV" },
    { canonical: "https://www.remiforge.dev/R%C3%A9sum%C3%A9%20%26%20CV%20%282026%29.pdf", label: "Encoded CV" },
  ]);
});

it("sitemap.xml and llms.txt share the catalog's encoded document address", () => {
  const catalog = discoveryCatalog([]);
  const { canonical } = catalog.documents[1];

  assert.include(buildSitemapXml(catalog), `<loc>${canonical}</loc>`);
  assert.include(buildAiIndex(catalog), `[Encoded CV](${canonical})`);
});

it("the first authored Experience owns a duplicate slug and its listing group", () => {
  const duplicate = { ...sampleEmployment, kind: "portfolio" as const, role: "Conflicting Duplicate" };
  const catalog = discoveryCatalog([sampleEmployment, duplicate]);
  const { employment, projects } = catalog.experienceListings();

  assert.strictEqual(employment.length, 1);
  assert.strictEqual(employment[0]?.title, catalog.experiences[0]?.title);
  assert.isEmpty(projects);
  assert.strictEqual(catalog.experiencesBySlug.get(sampleEmployment.slug), catalog.experiences[0]);
});

it("Discovery rejects encoded and normalized disallowed Experiences before projecting their content", () => {
  for (const slug of ["api/rpc/data", "./api/rpc/data"]) {
    let projectionReads = 0;
    const disallowed = countPropertyReads({ ...sampleEmployment, slug }, ["txt", "imageName"], () => {
      projectionReads++;
    });
    const catalog = discoveryCatalog([disallowed]);

    assert.isEmpty(catalog.experiences, slug);
    assert.strictEqual(projectionReads, 0, slug);
  }
});

it("only list documents project Experience summaries and share one listing pass", () => {
  let summaryReads = 0;
  const experience = countPropertyReads(sampleEmployment, ["txt"], () => {
    summaryReads++;
  });
  const catalog = discoveryCatalog([experience]);

  buildSitemapXml(catalog);
  assert.strictEqual(summaryReads, 0, "the sitemap does not read unused listing copy");

  buildAiIndex(catalog);
  buildHomeTwin(catalog);

  assert.strictEqual(summaryReads, 1, "the AI index and home Twin reuse the same listing projection");
});
