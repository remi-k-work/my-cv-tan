import { assert, it } from "@effect/vitest";
import { vi } from "vite-plus/test";
import { experiencePageAddress } from "@/domain/experience-address";
import { sampleEmployment } from "@/testing/fixtures";
import { buildEducationTwin, buildHomeTwin } from "../static-twins";
import { twinDocument } from "../twin-document";

vi.mock("@/domain/downloads", () => ({
  DOWNLOADABLE_DOCUMENTS: [
    { label: "Public CV", path: "/public-cv.pdf" },
    { label: "Internal CV", path: "/api/internal-cv.pdf" },
  ],
}));

it("the education Twin advertises only downloadable documents allowed by the Crawl policy", () => {
  const twin = twinDocument(buildEducationTwin([]));

  assert.include(twin, "[Public CV](https://www.remiforge.dev/public-cv.pdf)");
  assert.notInclude(twin, "internal-cv.pdf");
});

it("the home Twin rejects disallowed Experiences before projecting their listings", () => {
  let projectionReads = 0;
  const disallowed = {
    ...sampleEmployment,
    slug: "api/rpc/data",
    get txt() {
      projectionReads++;
      return sampleEmployment.txt;
    },
  };
  const twin = twinDocument(buildHomeTwin([disallowed]));
  const address = experiencePageAddress(disallowed.slug);

  assert.notInclude(twin, address.twinUrl);
  assert.include(twin, "_No entries._");
  assert.strictEqual(projectionReads, 0);
});
