import { assert, describe, it } from "@effect/vitest";
import { Iterable, Option, String } from "effect";
import { experienceKeywords, experienceLinks, excerpt } from "../helpers";

describe("excerpt", () => {
  it("returns text that already fits untouched", () => {
    assert.strictEqual(excerpt("Short text.", 160), "Short text.");
  });

  it("cuts at the last word boundary inside the limit and counts the suffix in the budget", () => {
    // The suffix is part of the budget, so the whole result — ellipsis included — stays within it
    assert.strictEqual(excerpt("one two three four", 12), "one two…");
    assert.strictEqual(String.length(excerpt("one two three four", 12)) <= 12, true);
    // The suffix can no longer push a truncated summary past the limit a search engine enforces
    assert.strictEqual(String.length(excerpt("word ", 7)) <= 7, true);
  });

  it("counts astral characters as one and never splits a surrogate pair", () => {
    // The suffix counts as one grapheme, so four emoji plus it fill a five-character limit exactly.
    const result = excerpt("😀😀😀😀😀😀", 5);

    assert.strictEqual(result, "😀😀😀😀…");
    assert.strictEqual(Iterable.size(result), 5);
    assert.isFalse(String.includes(result, "\uFFFD"));
  });

  it("finds a word boundary after astral characters without mixing grapheme and UTF-16 indexes", () => {
    assert.strictEqual(excerpt("😀😀 one two three", 13), "😀😀 one two…");
  });

  it("keeps combining marks and joined emoji intact and handles an empty limit", () => {
    assert.strictEqual(excerpt("e\u0301e\u0301e\u0301", 2), "e\u0301…");
    assert.strictEqual(excerpt("👩‍💻👩‍💻👩‍💻", 2), "👩‍💻…");
    assert.strictEqual(excerpt("Some text", 0), "");
  });
});

it("experience projections deduplicate normalized skills and validate external links", () => {
  assert.deepStrictEqual(experienceKeywords({ skillsUsed: ["TypeScript", " TypeScript\n ", "React"] }), ["TypeScript", "React"]);
  assert.deepStrictEqual(experienceLinks({ gitHubLink: "https://github.com/example/repo", liveLink: "javascript:alert(1)", videoLink: undefined }), {
    repository: Option.some("https://github.com/example/repo"),
    live: Option.none(),
    video: Option.none(),
  });
});
