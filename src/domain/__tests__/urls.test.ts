import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import {
  absoluteUrl,
  decodeExperienceSlug,
  experiencePath,
  experienceTwinPath,
  httpUrlOption,
  slugFromTwinUrl,
  urlPathname,
  validatedHref,
} from "@/domain/urls";

// These tests pin the URL math the HTML heads, Markdown twins, discovery documents and HTTP
// responses share. The Link-header serialization itself is covered in links.test.ts.

it("absoluteUrl resolves a site path against the canonical origin", () => {
  assert.strictEqual(absoluteUrl("/"), "https://www.remiforge.dev/");
  assert.strictEqual(absoluteUrl("/education"), "https://www.remiforge.dev/education");
  assert.strictEqual(absoluteUrl("/images/01-a.webp"), "https://www.remiforge.dev/images/01-a.webp");
});

it("httpUrlOption publishes only parseable http(s) destinations", () => {
  // Both web schemes pass through the URL parser, which normalizes what it can
  assert.deepStrictEqual(httpUrlOption("https://github.com/example/repo"), Option.some("https://github.com/example/repo"));
  assert.deepStrictEqual(httpUrlOption("http://example.com"), Option.some("http://example.com/"));
  // Content fields accept any non-empty string, so every other shape is dropped before a head,
  // graph or twin can publish it as a destination
  assert.deepStrictEqual(httpUrlOption("javascript:alert(1)"), Option.none());
  assert.deepStrictEqual(httpUrlOption("ftp://example.com/file"), Option.none());
  assert.deepStrictEqual(httpUrlOption("/relative"), Option.none());
  assert.deepStrictEqual(httpUrlOption("not a url"), Option.none());
});

it("validatedHref folds an absent authored field into the same None as a refused scheme", () => {
  // Every publisher of an experience link reads the field through this guard, so the optional
  // `gitHubLink` / `liveLink` / `videoLink` cases and the hostile-scheme case are one answer.
  assert.deepStrictEqual(validatedHref(undefined), Option.none());
  assert.deepStrictEqual(validatedHref(""), Option.none());
  assert.deepStrictEqual(validatedHref("https://github.com/example/repo"), Option.some("https://github.com/example/repo"));
  assert.deepStrictEqual(validatedHref("javascript:alert(1)"), Option.none());
  assert.deepStrictEqual(validatedHref("/relative"), Option.none());
});

it("experience paths encode one URL segment, including parentheses that would close a Markdown destination", () => {
  // encodeURIComponent leaves parentheses raw; the shared helper closes that gap everywhere a path
  // can be embedded in Markdown or XML, so a slug's parentheses never break its destination
  assert.strictEqual(experiencePath("role (senior) & more"), "/role%20%28senior%29%20%26%20more");
  // Non-ASCII slugs are percent-encoded rather than emitted raw
  assert.strictEqual(experiencePath("résumé"), "/r%C3%A9sum%C3%A9");
  // The twin route is the detail path with one suffix, so both always name the same document
  assert.strictEqual(experienceTwinPath("role (senior)"), "/role%20%28senior%29.md");
});

it("decodeExperienceSlug is the exact inverse of experiencePath for every encoded segment", () => {
  for (const slug of ["simple", "role (senior) & more", "résumé", "100% done", "a/b"]) {
    const segment = experiencePath(slug).slice(1);
    assert.deepStrictEqual(decodeExperienceSlug(segment), Option.some(slug));
  }
  // A malformed escape and an empty segment are both rejected rather than published as a slug
  assert.deepStrictEqual(decodeExperienceSlug("%ZZ"), Option.none());
  assert.deepStrictEqual(decodeExperienceSlug(""), Option.none());
});

it("slugFromTwinUrl extracts one decodable segment from a Twin URL and never throws on hostile input", () => {
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/benefit-finance.md"), Option.some("benefit-finance"));
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/benefit-finance.md?lang=pl"), Option.some("benefit-finance"));
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/my%20project.md"), Option.some("my project"));
  // A percent-encoded slash is data inside the one segment, not a nested route.
  assert.deepStrictEqual(slugFromTwinUrl("https://x.test/parent%2Fbenefit-finance.md"), Option.some("parent/benefit-finance"));
  // Degrades gracefully to None on malformed encodings, root, missing extension, or a nested path.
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
