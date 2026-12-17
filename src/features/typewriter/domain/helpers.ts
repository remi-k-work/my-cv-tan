// services, features, and other libraries
import { Array, Iterable, pipe, Random, Result, String } from "effect";

// constants
import { LOWERCASE_LETTERS } from "./constants";

// A helper function to split text while respecting word boundaries
export const chunkTextByWords = (text: string, maxLength: number) => {
  // Sanitize input and split into non-empty words
  const words = pipe(text, String.split(/\s+/), Array.filter(String.isNonEmpty));

  // Thread the active chunk through the words, emitting it only when the next word does not fit
  const [current, completed] = pipe(
    words,
    Array.mapAccum("", (current, word): readonly [string, Result.Result<string, void>] => {
      if (String.isEmpty(current)) return [word, Result.failVoid];

      const candidate = `${current} ${word}`;
      return String.length(candidate) <= maxLength ? [candidate, Result.failVoid] : [word, Result.succeed(current)];
    })
  );

  // The active chunk has no following word to flush it, so append it after the completed chunks
  const chunks = Array.filterMap(completed, (chunk) => chunk);
  return String.isEmpty(current) ? chunks : Array.append(chunks, current);
};

// Length of a text in user-visible characters (Unicode code points); typing emits one frame
// per code point, so delete counts must be measured in the same unit to stay aligned; using
// `String.length` would split surrogate pairs and delete past the intended word
export const charCount = (text: string) => Iterable.size(text);

// A random lowercase letter used for insertion typos
export const randomLetter = Random.choice(LOWERCASE_LETTERS);
