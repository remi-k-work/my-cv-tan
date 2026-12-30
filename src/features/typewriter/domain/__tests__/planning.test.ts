import { assert, describe, it } from "@effect/vitest";
import { Array, Effect, Option, Random, String } from "effect";
import { manuscriptTypoProbability, planScript, planTypo } from "../actions";
import { DeleteChars, TypeChars } from "../models";

describe("planTypo", () => {
  it.effect("leaves the word untouched without a typo roll", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* planTypo("hello").pipe(Random.withSeed("seed-1")), "hello");
    })
  );

  it.effect("skips a character", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* planTypo("hello").pipe(Random.withSeed("seed-4")), "hell");
    })
  );

  it.effect("inserts a random lowercase letter", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* planTypo("hello").pipe(Random.withSeed("seed-114")), "hsello");
    })
  );

  it.effect("swaps adjacent characters", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* planTypo("hello").pipe(Random.withSeed("seed-399")), "hlelo");
    })
  );

  it.effect("only emits input characters or lowercase letters", () =>
    Effect.gen(function* () {
      for (const seed of ["seed-1", "seed-4", "seed-114", "seed-195", "seed-264", "seed-369", "seed-399"]) {
        const typo = yield* planTypo("hello").pipe(Random.withSeed(seed));
        for (const char of typo) {
          assert.isTrue(String.includes("hello", char) || /[a-z]/.test(char), `unexpected character: ${char}`);
        }
      }
    })
  );
});

describe("planScript", () => {
  it.effect("types clean words directly with a trailing pause", () =>
    Effect.gen(function* () {
      const ops = yield* planScript("hi", { typo: (word) => Effect.succeed(word) });

      assert.strictEqual(Array.length(ops), 2);
      assert.deepStrictEqual(ops[0], TypeChars({ text: "hi " }));
      assert.strictEqual(ops[1]._tag, "Pause");
      if (ops[1]._tag === "Pause") {
        assert.isAtLeast(ops[1].millis, 60);
        assert.isAtMost(ops[1].millis, 100);
      }
    })
  );

  it.effect("types the typo, deletes it, then types the correct word", () =>
    Effect.gen(function* () {
      const ops = yield* planScript("hi", { typo: (word) => Effect.succeed(`${word}x`) });

      assert.strictEqual(Array.length(ops), 5);
      assert.deepStrictEqual(ops[0], TypeChars({ text: "hix " }));
      assert.strictEqual(ops[1]._tag, "Pause");
      assert.deepStrictEqual(ops[2], DeleteChars({ count: 4 }));
      assert.deepStrictEqual(ops[3], TypeChars({ text: "hi " }));
      assert.strictEqual(ops[4]._tag, "Pause");
    })
  );

  it.effect("scales typo frequency to roughly 5-8 corrections per Manuscript", () =>
    Effect.gen(function* () {
      for (const repetitions of [18, 23]) {
        const manuscript = String.trim(String.repeat("This sentence is repeated to fill a representative manuscript. ", repetitions));
        const counts = yield* Effect.forEach(Array.range(0, 99), (index) =>
          Effect.map(planScript(manuscript).pipe(Random.withSeed(`manuscript-seed-${repetitions}-${index}`)), (ops) =>
            Array.length(Array.filter(ops, (op) => op._tag === "DeleteChars"))
          )
        );
        const average = Array.reduce(counts, 0, (sum, count) => sum + count) / Array.length(counts);

        assert.isAtLeast(average, 5);
        assert.isAtMost(average, 8);
      }
    })
  );

  it.effect("shares one manuscript-level typo probability across paragraphs of varied length", () =>
    Effect.gen(function* () {
      const paragraphs = [
        String.trim(String.repeat("A short sentence sets the opening. ", 1)),
        String.trim(String.repeat("A medium paragraph keeps typing alongside the rest of the prose. ", 4)),
        String.trim(String.repeat("An unusually long paragraph would previously have capped its own typo rate. ", 30)),
        String.trim(String.repeat("A final short sentence closes the manuscript. ", 2)),
      ];
      const manuscript = Array.join(paragraphs, " ");
      const typoProbability = manuscriptTypoProbability(manuscript);

      // The whole Manuscript is long enough that its shared roll sits below the maximum, and
      // below the independent cap an unusually long Paragraph would otherwise derive
      assert.isBelow(typoProbability, manuscriptTypoProbability(Option.getOrThrow(Array.get(paragraphs, 2))));

      const counts = yield* Effect.forEach(Array.range(0, 99), (seedIndex) =>
        Effect.map(
          Effect.forEach(paragraphs, (paragraph, paragraphIndex) =>
            Effect.map(planScript(paragraph, { typoProbability }).pipe(Random.withSeed(`shared-typo-seed-${seedIndex}-${paragraphIndex}`)), (ops) =>
              Array.length(Array.filter(ops, (op) => op._tag === "DeleteChars"))
            )
          ),
          Array.reduce(0, (sum, count) => sum + count)
        )
      );
      const average = Array.reduce(counts, 0, (sum, count) => sum + count) / Array.length(counts);

      assert.isAtLeast(average, 5);
      assert.isAtMost(average, 8);
    })
  );
});
