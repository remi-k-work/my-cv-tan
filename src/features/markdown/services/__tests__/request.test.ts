import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import { absoluteUrl, experienceMarkdownPath } from "@/domain/urls";
import { documentName, slugFromMdPathname } from "../../domain/helpers";

it("slugFromMdPathname extracts one decodable segment and never throws on hostile input", () => {
  assert.deepStrictEqual(slugFromMdPathname("https://x.test/benefit-finance.md"), Option.some("benefit-finance"));
  assert.deepStrictEqual(slugFromMdPathname("https://x.test/benefit-finance.md?lang=pl"), Option.some("benefit-finance"));
  assert.deepStrictEqual(slugFromMdPathname("https://x.test/my%20project.md"), Option.some("my project"));
  // A percent-encoded slash is data inside the one segment, not a nested route.
  assert.deepStrictEqual(slugFromMdPathname("https://x.test/parent%2Fbenefit-finance.md"), Option.some("parent/benefit-finance"));
  // Degrades gracefully to None on malformed encodings, root, missing extension, or a nested path.
  for (const address of [
    "https://x.test/%zz.md",
    "https://x.test/%E0%A4%A.md",
    "https://x.test/",
    "https://x.test/.md",
    "https://x.test/benefit-finance",
    "https://x.test/parent/benefit-finance.md",
  ]) {
    assert.deepStrictEqual(slugFromMdPathname(address), Option.none(), `${address} must not resolve`);
  }
});

it("a published twin route parses back to the very slug it was built from", () => {
  for (const slug of ["benefit-finance", "my project", "résumé & more", "role (senior)", "C# .NET", "a/b"]) {
    assert.deepStrictEqual(slugFromMdPathname(absoluteUrl(experienceMarkdownPath(slug))), Option.some(slug), `${slug} twin route`);
  }
});

it("documentName names a route by its pathname and tolerates an unparseable URL", () => {
  assert.strictEqual(documentName("https://www.remiforge.dev/benefit-finance.md?lang=pl"), "/benefit-finance.md");
  assert.strictEqual(documentName("not a URL"), "not a URL");
});
