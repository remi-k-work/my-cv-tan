import { assert, it } from "@effect/vitest";
import { experiencePageAddress } from "../experience-address";

it("experience addresses encode one URL segment, including parentheses that would close a Markdown destination", () => {
  assert.strictEqual(experiencePageAddress("role (senior) & more").path, "/role%20%28senior%29%20%26%20more");
  assert.strictEqual(experiencePageAddress("résumé").path, "/r%C3%A9sum%C3%A9");
  assert.strictEqual(experiencePageAddress("role (senior)").twinPath, "/role%20%28senior%29.md");
  assert.strictEqual(experiencePageAddress("bad-\uD800-slug").path, "/bad-%EF%BF%BD-slug");
});
