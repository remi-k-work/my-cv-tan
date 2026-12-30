import { assert, describe, it } from "@effect/vitest";
import { Array, Effect, Option, String } from "effect";
import { charCount, chunkTextBySentences, randomLetter, splitOrphanTail } from "../helpers";
import { LOWERCASE_LETTERS, MAX_CHUNK_LENGTH, MIN_CHUNK_LENGTH } from "../constants";

describe("chunkTextBySentences", () => {
  it("packs whole sentences greedily up to the limit", () => {
    assert.deepStrictEqual(chunkTextBySentences("Alpha one. Beta two. Gamma three.", 25, 0), ["Alpha one. Beta two.", "Gamma three."]);
  });

  it("merges a short trailing paragraph into its predecessor", () => {
    const first = "The first sentence fills most of the paragraph width.";
    const tail = "Tiny tail.";

    assert.deepStrictEqual(chunkTextBySentences(`${first} ${tail}`, 60, 0), [first, tail]);
    assert.deepStrictEqual(chunkTextBySentences(`${first} ${tail}`, 60, 28), [`${first} ${tail}`]);
  });

  it("keeps merging a still-short tail until it reaches the minimum or only one paragraph remains", () => {
    assert.deepStrictEqual(chunkTextBySentences("A. B. C. D.", 4, 6), ["A.", "B. C. D."]);
    assert.deepStrictEqual(chunkTextBySentences("A. B. C. D.", 4, 20), ["A. B. C. D."]);
  });

  it("keeps a single sentence longer than the limit whole as an oversized paragraph", () => {
    const longSentence = "This single sentence is deliberately much longer than the tiny limit.";
    const text = `Short intro. ${longSentence} Final bit.`;

    assert.isAbove(charCount(longSentence), 20);
    assert.deepStrictEqual(chunkTextBySentences(text, 20, 0), ["Short intro.", longSentence, "Final bit."]);
  });

  it("measures limits in Unicode characters rather than UTF-16 code units", () => {
    assert.deepStrictEqual(chunkTextBySentences("Hi 👋. Go 🎉.", 11, 0), ["Hi 👋. Go 🎉."]);

    const first = "This first sentence fills most of the paragraph width.";
    const tail = `Ok ${String.repeat("👋", 13)}.`;
    assert.isTrue(charCount(tail) < 28);
    assert.isAtLeast(String.length(tail), 28);
    assert.deepStrictEqual(chunkTextBySentences(`${first} ${tail}`, 60, 28), [`${first} ${tail}`]);
  });

  it("does not split on abbreviations followed by lowercase continuation", () => {
    const cases: ReadonlyArray<readonly [string, Array<string>]> = [
      ["Użyj np. rzeczy. Potem.", ["Użyj np. rzeczy.", "Potem."]],
      ["To tzw. skrót. Dalej.", ["To tzw. skrót.", "Dalej."]],
      ["To tzn. termin. Dalej.", ["To tzn. termin.", "Dalej."]],
    ];

    for (const [text, expected] of cases) {
      assert.deepStrictEqual(chunkTextBySentences(text, 10, 0), expected);
    }
  });

  it("splits only before uppercase or the end of the text, including across closing quotes and brackets", () => {
    assert.deepStrictEqual(chunkTextBySentences('He said "Done." Then (we left.) Next.', 20, 0), ['He said "Done."', "Then (we left.)", "Next."]);
    assert.deepStrictEqual(chunkTextBySentences("First sentence. lowercase continues here. Final one! Ładny koniec.", 15, 0), [
      "First sentence. lowercase continues here.",
      "Final one!",
      "Ładny koniec.",
    ]);
  });

  it("normalizes whitespace so no paragraph starts or ends with whitespace", () => {
    const paragraphs = chunkTextBySentences("  First   sentence\there.  Second\nsentence  ", 22, 0);

    assert.deepStrictEqual(paragraphs, ["First sentence here.", "Second sentence"]);
    for (const paragraph of paragraphs) {
      assert.strictEqual(paragraph, String.trim(paragraph));
      assert.notInclude(paragraph, "  ");
    }
  });

  it("returns no paragraphs for empty or whitespace-only text", () => {
    for (const text of ["", " ", "\t", "\n  \n"]) {
      assert.deepStrictEqual(chunkTextBySentences(text, 80, 28), []);
    }
  });

  it("reproduces every word in order when reassembled with single spaces", () => {
    const text = "  First   sentence here. Second sentence has\nmore words!  Third one?  ";
    const normalized = "First sentence here. Second sentence has more words! Third one?";
    const paragraphs = chunkTextBySentences(text, 30, 0);

    assert.isAbove(Array.length(paragraphs), 1);
    assert.strictEqual(Array.join(paragraphs, " "), normalized);
    assert.deepStrictEqual(
      Array.flatMap(paragraphs, (paragraph) => String.split(paragraph, " ")),
      String.split(normalized, " ")
    );
  });

  it("honours the page's own chunk and minimum lengths as workable limits", () => {
    const paragraphs = chunkTextBySentences(String.trim(String.repeat("This sentence is repeated everywhere. ", 12)), MAX_CHUNK_LENGTH, MIN_CHUNK_LENGTH);

    assert.isAbove(Array.length(paragraphs), 1);
    for (const paragraph of paragraphs) {
      assert.isAtMost(charCount(paragraph), MAX_CHUNK_LENGTH);
    }
  });
});

describe("splitOrphanTail", () => {
  it("signals no tail for empty and whitespace-only paragraphs", () => {
    for (const paragraph of ["", " ", "\t", "\n  \n"]) {
      assert.deepStrictEqual(splitOrphanTail(paragraph), Option.none());
    }
  });

  it("signals no tail for a single word", () => {
    for (const paragraph of ["Samotne", "Word.", "  Samotne  "]) {
      assert.deepStrictEqual(splitOrphanTail(paragraph), Option.none());
    }
  });

  it("binds an exactly two-word paragraph with an empty head", () => {
    assert.deepStrictEqual(splitOrphanTail("two words"), Option.some({ head: "", tail: "two words" }));
  });

  it("splits many words into the preceding head and the final two words", () => {
    assert.deepStrictEqual(splitOrphanTail("one two three four five"), Option.some({ head: "one two three", tail: "four five" }));
  });

  it("normalizes irregular whitespace to single separating spaces", () => {
    assert.deepStrictEqual(splitOrphanTail("  one\t two\n\nthree   four  "), Option.some({ head: "one two", tail: "three four" }));
  });

  it("keeps punctuation and closing quotes attached to the tail words", () => {
    assert.deepStrictEqual(splitOrphanTail('He said "well done."'), Option.some({ head: "He said", tail: '"well done."' }));
    assert.deepStrictEqual(
      splitOrphanTail("The sentence closes with a “quoted phrase.”"),
      Option.some({ head: "The sentence closes with a", tail: "“quoted phrase.”" })
    );
  });

  it("preserves Polish diacritics exactly", () => {
    assert.deepStrictEqual(splitOrphanTail("Zażółć gęślą jaźń"), Option.some({ head: "Zażółć", tail: "gęślą jaźń" }));
  });
});

describe("charCount", () => {
  it("counts code points, so an astral character is one character rather than two", () => {
    assert.strictEqual(charCount(""), 0);
    assert.strictEqual(charCount("a"), 1);
    assert.strictEqual(charCount("aeiou"), 5);
    assert.strictEqual(charCount("Zażółć gęślą jaźń"), 17);
    assert.strictEqual(charCount("😀😀😀"), 3);
  });
});

describe("randomLetter", () => {
  it.effect("always draws from the insertion alphabet", () =>
    Effect.gen(function* () {
      for (let draw = 0; draw < 20; draw++) {
        const letter = yield* randomLetter;
        assert.isTrue(Array.contains(LOWERCASE_LETTERS, letter), `"${letter}" is not a lowercase letter`);
      }
    })
  );
});
