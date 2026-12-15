import { assert, it } from "@effect/vitest";
import { vi } from "vite-plus/test";
import { buildAiIndex } from "../ai-index";
import { discoveryCatalog } from "../catalog";
import { buildSitemapXml } from "../sitemap";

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
