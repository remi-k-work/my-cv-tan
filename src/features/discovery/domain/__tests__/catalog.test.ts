import { assert, it } from "@effect/vitest";
import { vi } from "vite-plus/test";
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
