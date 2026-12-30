// services, features, and other libraries
import { Array, Effect, Number, Option, Random, String, pipe } from "effect";
import { charCount, randomLetter } from "./helpers";
import { DeleteChars, Pause, TypeChars } from "./models";

// types
import type { TypewriterOp } from "./models";

// constants
import { TARGET_TYPOS_PER_MANUSCRIPT, TYPO_PROBABILITY, TYPO_SKIP_SHARE, TYPO_SWAP_SHARE } from "./constants";

// Simulates a human typo for a single word; an adjacent-character swap, a skipped character, or an inserted random lowercase letter
export const planTypo = Effect.fnUntraced(function* (word: string, probability = TYPO_PROBABILITY) {
  const chars = Array.fromIterable(word);
  const result: Array<string> = [];
  let i = 0;

  while (i < Array.length(chars)) {
    // The character under the cursor, read once: every branch below either keeps it, swaps it, or
    // drops it, so naming it keeps the stride arithmetic from repeating the subscript
    const char = chars[i];

    // Most characters pass through untouched
    if ((yield* Random.next) >= probability) {
      result.push(char);
      i += 1;
      continue;
    }

    const roll = yield* Random.next;

    // Swap with the adjacent character, consuming both
    if (roll < TYPO_SWAP_SHARE && i < Array.length(chars) - 1) {
      result.push(chars[i + 1], char);
      i += 2;
      continue;
    }

    // Skip the character
    if (roll < TYPO_SKIP_SHARE) {
      i += 1;
      continue;
    }

    // Insert a random lowercase letter after the character
    result.push(char, yield* randomLetter);
    i += 1;
  }

  return Array.join(result, "");
});

// Plans the script for one word: either type it straight away, or type the typo, pause, delete it, then type the correct word
const planWord = Effect.fnUntraced(function* (word: string, typo: (word: string) => Effect.Effect<string>) {
  const typoWord = yield* typo(word);
  const pauseAfterWord = yield* Random.nextIntBetween(60, 100);

  if (word === typoWord) return [TypeChars({ text: `${word} ` }), Pause({ millis: pauseAfterWord })];

  const pauseAfterTypo = yield* Random.nextIntBetween(60, 250);
  return [
    TypeChars({ text: `${typoWord} ` }),
    Pause({ millis: pauseAfterTypo }),
    DeleteChars({ count: charCount(typoWord) + 1 }),
    TypeChars({ text: `${word} ` }),
    Pause({ millis: pauseAfterWord }),
  ];
});

// Scales the per-character typo roll down from the whole Manuscript's character count so it
// averages ~5-8 corrections instead of letting each Paragraph derive its own cap
export const manuscriptTypoProbability = (fullText: string) => {
  const characters = charCount(fullText);
  if (characters <= 0) return TYPO_PROBABILITY;
  return Number.min(TYPO_PROBABILITY, TARGET_TYPOS_PER_MANUSCRIPT / characters);
};

interface PlanScriptOptions {
  readonly typo?: (word: string) => Effect.Effect<string>;
  readonly typoProbability?: number;
}

// Plans the full animation script for a text; type each word, and when the typo simulation alters a word, type the typo, pause, delete it
// then type the correct word; the `typo` step is injectable so tests can force exact scenarios without depending on randomness,
// and `typoProbability` lets the caller share one Manuscript-level roll across every Paragraph
export const planScript = (fullText: string, options?: PlanScriptOptions): Effect.Effect<ReadonlyArray<TypewriterOp>> => {
  const maybeOptions = Option.fromNullishOr(options);
  const typo = Option.flatMap(maybeOptions, (option) => Option.fromNullishOr(option.typo));
  const typoProbability = Option.getOrElse(
    Option.flatMap(maybeOptions, (option) => Option.fromNullishOr(option.typoProbability)),
    () => manuscriptTypoProbability(fullText)
  );
  const injectTypo = Option.getOrElse(typo, () => (word: string) => planTypo(word, typoProbability));

  return pipe(
    fullText,
    String.split(" "),
    Array.filter(String.isNonEmpty),
    Effect.forEach((word) => planWord(word, injectTypo)),
    Effect.map(Array.flatten)
  );
};
