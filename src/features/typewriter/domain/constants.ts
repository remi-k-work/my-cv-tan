// services, features, and other libraries
import { cn } from "@/lib/utils";

// types
import { TypewriterFrame } from "./models";

// constants
export const MAX_CHUNK_LENGTH = 80;
export const MIN_CHUNK_LENGTH = 28;
export const TYPING_BUDGET_MILLIS = 25_000;
export const INTER_PARAGRAPH_BREATH = 500;
export const TYPING_SPEED = 80;
export const DELETING_SPEED = 80;
export const MIN_FRAME_HOLD_MILLIS = 5;

// Maximum per-character typo roll; longer Manuscripts scale down toward the target corrections
export const TYPO_PROBABILITY = 0.006;
export const TARGET_TYPOS_PER_MANUSCRIPT = 6.5;

// The three typo kinds share the roll's remaining range equally: below the first share the typo
// swaps the character with its neighbor, below the second it is skipped, and the rest inserts a
// random letter after it
export const TYPO_SWAP_SHARE = 0.33;
export const TYPO_SKIP_SHARE = 0.66;

// The alphabet insertion typos draw from; a non-empty tuple lets Random.choice stay total
export const LOWERCASE_LETTERS = [
  "a",
  "b",
  "c",
  "d",
  "e",
  "f",
  "g",
  "h",
  "i",
  "j",
  "k",
  "l",
  "m",
  "n",
  "o",
  "p",
  "q",
  "r",
  "s",
  "t",
  "u",
  "v",
  "w",
  "x",
  "y",
  "z",
] as const;

// The frame before the first emission: nothing typed yet, so every paragraph renders empty
export const NOT_STARTED: TypewriterFrame = { index: -1, text: "" };

// Shared vertical rhythm so the static Manuscript and animated Typewriter stay layout-identical
export const MANUSCRIPT_CLASS = cn("flex flex-col gap-3 sm:gap-4");

// Shared paragraph presentation so the static Manuscript and animated Typewriter stay layout-identical
export const PARAGRAPH_CLASS = cn("mx-auto max-w-[35ch] text-left text-wrap sm:max-w-prose sm:text-center");
