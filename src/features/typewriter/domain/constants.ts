// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Record } from "effect";

// types
import type { ParagraphSnapshot, TypewriterSnapshot } from "./models";

// constants
export const MAX_CHUNK_LENGTH = 80;
export const MIN_CHUNK_LENGTH = 28;
export const PREVIEW_HOLD_MILLIS = 800;
export const CARET_LEAD_IN_MILLIS = 200;
export const TYPING_BUDGET_MILLIS = 24_000;
export const WAVE_STAGGER_MILLIS = 300;
export const PARAGRAPH_FINISH_HOLD_MILLIS = 250;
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

// The snapshot before the first emission: nothing typed yet, so every paragraph stays pending
export const EMPTY_SNAPSHOT: TypewriterSnapshot = Record.empty<string, ParagraphSnapshot>();

// Shared Paragraph geometry, measure, and alignment; the two surfaces differ deliberately in wrap
// style: static Manuscript optimizes the settled rag with text-pretty, while animated Typewriter
// keeps greedy text-wrap so the grid sizer's typed prefix stays stable on every frame
const PARAGRAPH_BASE_CLASS = cn("mx-auto max-w-[35ch] text-left sm:max-w-prose sm:text-center");
export const MANUSCRIPT_PARAGRAPH_CLASS = cn(PARAGRAPH_BASE_CLASS, "text-pretty");
export const TYPEWRITER_PARAGRAPH_CLASS = cn(PARAGRAPH_BASE_CLASS, "text-wrap");
