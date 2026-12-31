import { assert, describe, it } from "@effect/vitest";
import { Iterable, Option, String } from "effect";
import { PARALLAX_MAX_OFFSET_PERCENT } from "../constants";
import { experienceKeywords, experienceLinks, excerpt, parallaxOffsetPercent } from "../helpers";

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

it("parallax tween math keeps the centred slide at identity and counter-translates one full travel per slide step", () => {
  const snapStep = 0.15;
  const maxOffset = PARALLAX_MAX_OFFSET_PERCENT;
  assert.strictEqual(parallaxOffsetPercent(0.5, 0.5, snapStep), 0);

  const rightNeighbour = parallaxOffsetPercent(0.65, 0.5, snapStep);
  const leftNeighbour = parallaxOffsetPercent(0.35, 0.5, snapStep);
  assert.closeTo(rightNeighbour, -maxOffset, 1e-9);
  assert.closeTo(leftNeighbour, maxOffset, 1e-9);

  const halfway = parallaxOffsetPercent(0.575, 0.5, snapStep);
  assert.closeTo(halfway, -maxOffset / 2, 1e-9);

  // Longer rails use a smaller progress step for the same one-slide travel
  assert.closeTo(parallaxOffsetPercent(0.23, 0.2, 0.03), -maxOffset, 1e-9);
  assert.closeTo(parallaxOffsetPercent(0.2, 0.23, 0.03), maxOffset, 1e-9);

  // Beyond one slide step the offset clamps at the configured maximum
  assert.strictEqual(parallaxOffsetPercent(1, 0, snapStep), -maxOffset);
  assert.strictEqual(parallaxOffsetPercent(0, 1, snapStep), maxOffset);

  // A single-slide rail has no step and stays at identity
  assert.strictEqual(parallaxOffsetPercent(0, 0.5, 0), 0);
});

it("experience projections deduplicate normalized skills and validate external links", () => {
  assert.deepStrictEqual(experienceKeywords({ skillsUsed: ["TypeScript", " TypeScript\n ", "React"] }), ["TypeScript", "React"]);
  assert.deepStrictEqual(experienceLinks({ gitHubLink: "https://github.com/example/repo", liveLink: "javascript:alert(1)", videoLink: undefined }), {
    repository: Option.some("https://github.com/example/repo"),
    live: Option.none(),
    video: Option.none(),
  });
});
