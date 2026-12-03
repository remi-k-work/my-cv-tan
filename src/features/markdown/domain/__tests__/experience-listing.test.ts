import { assert, it } from "@effect/vitest";
import { indexListing, twinListing } from "../experience-listing";
import { sampleEmployment } from "@/testing/fixtures";

it("the Twin's listing line carries no citation while the AI index's line appends the canonical HTML one", () => {
  // One shared projection serves both English list surfaces; the only difference is the citation.
  const twin = twinListing(sampleEmployment);

  assert.strictEqual(
    twin,
    "[Full-Stack Developer at Sample Co](https://www.remiforge.dev/sample-role.md): Built things with \\*\\*care\\*\\* and #hashtags. (Mar 2026)"
  );
  assert.strictEqual(
    indexListing(sampleEmployment),
    "[Full-Stack Developer at Sample Co](https://www.remiforge.dev/sample-role.md): Built things with \\*\\*care\\*\\* and #hashtags. (Mar 2026) [HTML](https://www.remiforge.dev/sample-role)"
  );
});

it("the index listing encodes the Twin URL as one path segment", () => {
  // The listing owns the absolute Twin URL, so an authored slug with reserved characters must stay
  // one encoded path segment in both the retrieval link and the citation.
  const line = indexListing({ ...sampleEmployment, slug: "résumé & more" });

  assert.include(line, "(https://www.remiforge.dev/r%C3%A9sum%C3%A9%20%26%20more.md)");
  assert.include(line, "[HTML](https://www.remiforge.dev/r%C3%A9sum%C3%A9%20%26%20more)");
});
