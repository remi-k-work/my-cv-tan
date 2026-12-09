// services, features, and other libraries
import { assert, describe, it } from "@effect/vitest";
import { Option } from "effect";
import { experienceFromList, experienceKeywords, experienceLinks, excerpt, haveSameExperienceSlugs } from "../helpers";

describe("excerpt", () => {
  it("returns text that already fits untouched", () => {
    assert.strictEqual(excerpt("Short text.", 160), "Short text.");
  });

  it("cuts at the last word boundary inside the limit and counts the suffix in the budget", () => {
    // The suffix is part of the budget, so the whole result — ellipsis included — stays within it
    assert.strictEqual(excerpt("one two three four", 12), "one two…");
    assert.strictEqual(excerpt("one two three four", 12).length <= 12, true);
    // The suffix can no longer push a truncated summary past the limit a search engine enforces
    assert.strictEqual(excerpt("word ", 7).length <= 7, true);
  });

  it("counts astral characters as one and never splits a surrogate pair", () => {
    // The suffix counts as one grapheme, so four emoji plus it fill a five-character limit exactly.
    const result = excerpt("😀😀😀😀😀😀", 5);

    assert.strictEqual(result, "😀😀😀😀…");
    assert.strictEqual(Array.from(result).length, 5);
    assert.isFalse(result.includes("\uFFFD"));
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

describe("haveSameExperienceSlugs", () => {
  it("accepts the same unique route identities regardless of localized display order", () => {
    assert.isTrue(haveSameExperienceSlugs([{ slug: "role-a" }, { slug: "project-b" }], [{ slug: "project-b" }, { slug: "role-a" }]));
  });

  it("rejects missing, extra, or duplicated route identities", () => {
    const english = [{ slug: "role-a" }, { slug: "project-b" }];

    assert.isFalse(haveSameExperienceSlugs(english, [{ slug: "role-a" }]));
    assert.isFalse(haveSameExperienceSlugs(english, [...english, { slug: "project-c" }]));
    assert.isFalse(haveSameExperienceSlugs(english, [{ slug: "role-a" }, { slug: "role-a" }]));
    assert.isFalse(haveSameExperienceSlugs([{ slug: "role-a" }, { slug: "role-a" }], english));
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

it("experienceFromList locates an experience by slug", () => {
  const sample = {
    kind: "employment" as const,
    slug: "sample-role",
    year: "2026",
    role: "Dev",
    company: "Co",
    txt: "Work.",
    imageName: "01",
    skillsUsed: ["TS"] as [string, ...Array<string>],
  };

  assert.deepStrictEqual(experienceFromList([], "missing"), Option.none());
  assert.deepStrictEqual(experienceFromList([sample], "missing"), Option.none());
  assert.deepStrictEqual(experienceFromList([sample], "sample-role"), Option.some(sample));
});
