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
