// services, features, and other libraries
import { Array, Iterable, Option, pipe, Random, Result, String } from "effect";

// constants
import { LOWERCASE_LETTERS, MAX_CHUNK_LENGTH, MIN_CHUNK_LENGTH } from "./constants";

// A sentence boundary is sentence-ending punctuation, optionally followed by a closing quote or
// bracket, then whitespace, then an uppercase letter; abbreviations followed by lowercase stay put
const SENTENCE_BOUNDARY = /(?<=[.!?…]+["'”’»)\]}]*)\s+(?=\p{Lu})/u;

const normalizeWhitespace = (text: string) => pipe(text, String.trim, String.replace(/\s+/gu, " "));

const mergeShortTail = (paragraphs: Array<string>, minChunkLength: number): Array<string> => {
  if (Array.length(paragraphs) < 2) return paragraphs;

  const tail = Array.last(paragraphs);
  const predecessor = Array.last(Array.dropRight(paragraphs, 1));
  if (Option.isNone(tail) || Option.isNone(predecessor) || charCount(tail.value) >= minChunkLength) return paragraphs;

  const merged = Array.append(Array.dropRight(paragraphs, 2), `${predecessor.value} ${tail.value}`);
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
      return charCount(candidate) <= maxLength ? [candidate, Result.failVoid] : [sentence, Result.succeed(current)];
    })
  );

  // The active paragraph has no following sentence to flush it, so append it after the completed paragraphs
  const paragraphs = Array.getSuccesses(completed);
  const packed = String.isEmpty(current) ? paragraphs : Array.append(paragraphs, current);
  return mergeShortTail(packed, minChunkLength);
};

// The production Manuscript paragraph seam: one place decides how an Experience description is split
export const manuscriptParagraphs = (text: string) => chunkTextBySentences(text, MAX_CHUNK_LENGTH, MIN_CHUNK_LENGTH);

export interface OrphanTail {
  readonly head: string;
  readonly tail: string;
}

// Splits a Paragraph into its preceding head and its last two whitespace-separated words, so a
// static Manuscript can bind the tail without inserting invisible characters into the copy
export const splitOrphanTail = (paragraph: string): Option.Option<OrphanTail> => {
  const words = pipe(normalizeWhitespace(paragraph), String.split(" "), Array.filter(String.isNonEmpty));
  if (Array.length(words) < 2) return Option.none();

  return Option.some({
    head: pipe(words, Array.dropRight(2), Array.join(" ")),
    tail: pipe(words, Array.takeRight(2), Array.join(" ")),
  });
};

// Length of a text in user-visible characters (Unicode code points); typing emits one frame
// per code point, so delete counts must be measured in the same unit to stay aligned; using
// `String.length` would split surrogate pairs and delete past the intended word
export const charCount = (text: string) => Iterable.size(text);

// A random lowercase letter used for insertion typos
export const randomLetter = Random.choice(LOWERCASE_LETTERS);
