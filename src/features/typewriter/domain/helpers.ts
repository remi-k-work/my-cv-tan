// services, features, and other libraries
import { Array, Iterable, pipe, Random, Result, String } from "effect";

// constants
import { LOWERCASE_LETTERS } from "./constants";

// A sentence boundary is sentence-ending punctuation, optionally followed by a closing quote or
// bracket, then whitespace, then an uppercase letter; abbreviations followed by lowercase stay put
const SENTENCE_BOUNDARY = /(?<=[.!?…]+["'”’»)\]}]*)\s+(?=\p{Lu})/u;

const normalizeWhitespace = (text: string) => pipe(text, String.trim, String.replace(/\s+/gu, " "));

const mergeShortTail = (paragraphs: Array<string>, minChunkLength: number): Array<string> => {
  if (paragraphs.length < 2) return paragraphs;

  const tail = paragraphs[paragraphs.length - 1];
  if (String.length(tail) >= minChunkLength) return paragraphs;

  const predecessor = paragraphs[paragraphs.length - 2];
  const merged = Array.append(Array.take(paragraphs, paragraphs.length - 2), `${predecessor} ${tail}`);
  return mergeShortTail(merged, minChunkLength);
};

// Splits prose into sentence-aligned paragraphs, packing whole sentences greedily up to maxLength
export const chunkTextBySentences = (text: string, maxLength: number, minChunkLength: number) => {
  const normalized = normalizeWhitespace(text);
  if (String.isEmpty(normalized)) return [];

  const sentences = pipe(normalized, String.split(SENTENCE_BOUNDARY), Array.map(String.trim), Array.filter(String.isNonEmpty));

  // Thread the active paragraph through the sentences, emitting it only when the next sentence does not fit
  const [current, completed] = pipe(
    sentences,
    Array.mapAccum("", (current, sentence): readonly [string, Result.Result<string, void>] => {
      if (String.isEmpty(current)) return [sentence, Result.failVoid];

      const candidate = `${current} ${sentence}`;
      return String.length(candidate) <= maxLength ? [candidate, Result.failVoid] : [sentence, Result.succeed(current)];
    })
  );

  // The active paragraph has no following sentence to flush it, so append it after the completed paragraphs
  const paragraphs = Array.getSuccesses(completed);
  const packed = String.isEmpty(current) ? paragraphs : Array.append(paragraphs, current);
  return mergeShortTail(packed, minChunkLength);
};

// Length of a text in user-visible characters (Unicode code points); typing emits one frame
// per code point, so delete counts must be measured in the same unit to stay aligned; using
// `String.length` would split surrogate pairs and delete past the intended word
export const charCount = (text: string) => Iterable.size(text);

// A random lowercase letter used for insertion typos
export const randomLetter = Random.choice(LOWERCASE_LETTERS);
