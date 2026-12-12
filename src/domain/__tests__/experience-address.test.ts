import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import { experiencePageAddress, slugFromTwinUrl } from "../experience-address";

it("experience addresses encode one URL segment, including parentheses that would close a Markdown destination", () => {
  assert.strictEqual(experiencePageAddress("role (senior) & more").path, "/role%20%28senior%29%20%26%20more");
  assert.strictEqual(experiencePageAddress("résumé").path, "/r%C3%A9sum%C3%A9");
  assert.strictEqual(experiencePageAddress("role (senior)").twinPath, "/role%20%28senior%29.md");
  assert.strictEqual(experiencePageAddress("bad-\uD800-slug").path, "/bad-%EF%BF%BD-slug");
});

it("slugFromTwinUrl extracts one decodable segment from a Twin URL and never throws on hostile input", () => {
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/benefit-finance.md"), Option.some("benefit-finance"));
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/benefit-finance.md?lang=pl"), Option.some("benefit-finance"));
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/my%20project.md"), Option.some("my project"));
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/parent%2Fbenefit-finance.md"), Option.some("parent/benefit-finance"));
  for (const address of [
    "https://x.test/%zz.md",
    "https://x.test/%E0%A4%A.md",
    "https://x.test/",
    "https://x.test/.md",
    "https://x.test/benefit-finance",
    "https://x.test/parent/benefit-finance.md",
  ]) {
    assert.deepStrictEqual(slugFromTwinUrl(address), Option.none(), `${address} must not resolve`);
  }
});

it("a published twin route parses back to the very slug it was built from", () => {
  for (const slug of ["benefit-finance", "my project", "résumé & more", "role (senior)", "C# .NET", "a/b"]) {
    assert.deepStrictEqual(slugFromTwinUrl(experiencePageAddress(slug).twinUrl), Option.some(slug), `${slug} twin route`);
  }
});
