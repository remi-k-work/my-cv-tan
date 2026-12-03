import { assert, it } from "@effect/vitest";
import { experienceListing } from "../experience-listing";
import { sampleEmployment } from "@/testing/fixtures";

it("experienceListing renders the Twin's line uncited and the AI index's line with the canonical citation", () => {
  // One builder serves both English list surfaces; the only difference is the citation decision.
  const twinLine = experienceListing(sampleEmployment, { cite: false });
  const indexLine = experienceListing(sampleEmployment, { cite: true });

  assert.strictEqual(
    twinLine,
    "[Full-Stack Developer at Sample Co](https://www.remiforge.dev/sample-role.md): Built things with \\*\\*care\\*\\* and #hashtags. (Mar 2026)"
  );
  assert.strictEqual(
    indexLine,
    "[Full-Stack Developer at Sample Co](https://www.remiforge.dev/sample-role.md): Built things with \\*\\*care\\*\\* and #hashtags. (Mar 2026) [HTML](https://www.remiforge.dev/sample-role)"
  );
});

it("experienceListing encodes the Twin URL as one path segment", () => {
  // The listing owns the absolute Twin URL, so an authored slug with reserved characters must stay
  // one encoded path segment in both the retrieval link and the citation.
  const line = experienceListing({ ...sampleEmployment, slug: "résumé & more" }, { cite: true });

  assert.include(line, "(https://www.remiforge.dev/r%C3%A9sum%C3%A9%20%26%20more.md)");
  assert.include(line, "[HTML](https://www.remiforge.dev/r%C3%A9sum%C3%A9%20%26%20more)");
});
