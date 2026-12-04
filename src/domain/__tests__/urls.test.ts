import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import { absoluteUrl, experiencePath, experienceTwinPath, httpUrlOption, slugFromTwinUrl, urlPathname, validatedHref } from "@/domain/urls";

it("httpUrlOption publishes only parseable http(s) destinations", () => {
  assert.deepStrictEqual(httpUrlOption("https://github.com/example/repo"), Option.some("https://github.com/example/repo"));
  assert.deepStrictEqual(httpUrlOption("http://example.com"), Option.some("http://example.com/"));
  assert.deepStrictEqual(httpUrlOption("javascript:alert(1)"), Option.none());
  assert.deepStrictEqual(httpUrlOption("ftp://example.com/file"), Option.none());
  assert.deepStrictEqual(httpUrlOption("/relative"), Option.none());
  assert.deepStrictEqual(httpUrlOption("not a url"), Option.none());
});

it("validatedHref folds an absent authored field into the same None as a refused scheme", () => {
  assert.deepStrictEqual(validatedHref(undefined), Option.none());
  assert.deepStrictEqual(validatedHref(""), Option.none());
  assert.deepStrictEqual(validatedHref("https://github.com/example/repo"), Option.some("https://github.com/example/repo"));
  assert.deepStrictEqual(validatedHref("javascript:alert(1)"), Option.none());
  assert.deepStrictEqual(validatedHref("/relative"), Option.none());
});

it("experience paths encode one URL segment, including parentheses that would close a Markdown destination", () => {
  assert.strictEqual(experiencePath("role (senior) & more"), "/role%20%28senior%29%20%26%20more");
  assert.strictEqual(experiencePath("résumé"), "/r%C3%A9sum%C3%A9");
  assert.strictEqual(experienceTwinPath("role (senior)"), "/role%20%28senior%29.md");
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
    assert.deepStrictEqual(slugFromTwinUrl(absoluteUrl(experienceTwinPath(slug))), Option.some(slug), `${slug} twin route`);
  }
});

it("urlPathname names a route by its pathname and tolerates an unparseable URL", () => {
  assert.strictEqual(urlPathname("https://www.remiforge.dev/benefit-finance.md?lang=pl"), "/benefit-finance.md");
  assert.strictEqual(urlPathname("not a URL"), "not a URL");
});
