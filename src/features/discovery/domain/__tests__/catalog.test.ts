import { assert, it } from "@effect/vitest";
import { Array, Option } from "effect";
import { vi } from "vite-plus/test";
import { buildAiIndex } from "../ai-index";
import { discoveryCatalog } from "../catalog";
import { buildSitemapXml } from "../sitemap";
import { buildHomeTwin } from "@/features/twins/domain/static-twins";
import { sampleEmployment } from "@/testing/fixtures";
import { countPropertyReads } from "@/testing/property-reads";
import { experiencePageReference } from "@/features/experience/domain/page-projection";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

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

it("the first authored Experience owns a duplicate slug and its listing group", () => {
  const duplicate = { ...sampleEmployment, kind: "portfolio" as const, role: "Conflicting Duplicate" };
  const catalog = discoveryCatalog([sampleEmployment, duplicate]);
  const { employment, projects } = catalog.experienceListings();

  assert.strictEqual(Array.length(employment), 1);
  const firstAddress = catalog.experiences[0]?.address;
  assert.isDefined(firstAddress);
  assert.strictEqual(employment[0]?.title, experiencePageReference(sampleEmployment, SOURCE_LOCALIZER, firstAddress).title);
  assert.isEmpty(projects);
  assert.strictEqual(Option.getOrThrow(catalog.experienceBySlug(sampleEmployment.slug)), catalog.experiences[0]);
  assert.isTrue(Option.isNone(catalog.experienceBySlug("missing")));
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

it("only list documents project Experience copy and share one listing pass", () => {
  const reads = { role: 0, txt: 0 };
  const experience = countPropertyReads(sampleEmployment, ["role", "txt"], (property) => {
    reads[property]++;
  });
  const catalog = discoveryCatalog([experience]);

  buildSitemapXml(catalog);
  catalog.experienceBySlug(experience.slug);
  assert.deepStrictEqual(reads, { role: 0, txt: 0 }, "address-only consumers do not project titles or summaries");

  buildAiIndex(catalog);
  buildHomeTwin(catalog);

  assert.deepStrictEqual(reads, { role: 1, txt: 1 }, "the AI index and home Twin share one listing projection");
});
