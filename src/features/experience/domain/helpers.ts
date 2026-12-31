// services, features, and other libraries
import { Array, Match, Number, Option, pipe, String } from "effect";
import { msg } from "gt-i18n";
import { inlineText } from "@/domain/helpers";
import { validatedHref } from "@/domain/urls";

// types
import type { Translate } from "@/domain/models";
import type { Experience } from "./models";

// constants
// Maximum counter-translation of the screenshot layer, as a percentage of the layer's own width
// The layer's painted overhang and the rail's clip determine how much of this travel stays in view
export const PARALLAX_MAX_OFFSET_PERCENT = 32;

const EXCERPT_SUFFIX = "…";
const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, { granularity: "grapheme" });

const graphemes = (text: string) => Array.map(Array.fromIterable(GRAPHEME_SEGMENTER.segment(text)), ({ segment }) => segment);
const EXCERPT_SUFFIX_LENGTH = Array.length(graphemes(EXCERPT_SUFFIX));

// Keep headlines consistent across route metadata, JSON-LD, UI headings, and Twins; the English
// source is the same function resolved through SOURCE_LOCALIZER
export const experienceHeadline = (experience: Pick<Experience, "kind" | "role" | "company">, translate: Translate) =>
  Match.value(experience).pipe(
    Match.discriminatorsExhaustive("kind")({
      employment: ({ role, company }) => translate(msg`${{ role }} at ${{ company }}`),
      portfolio: ({ role }) => translate(msg`Portfolio project: ${{ role }}`),
    })
  );

// Normalizes whitespace before deduplicating so HTML JSON-LD keywords and Twin skills stay identical
export const experienceKeywords = ({ skillsUsed }: Pick<Experience, "skillsUsed">): Array.NonEmptyReadonlyArray<string> =>
  pipe(skillsUsed, Array.map(inlineText), Array.dedupe);

// Validates authored external URLs once so HTML, JSON-LD and Twins enforce identical destination safety
export const experienceLinks = ({ gitHubLink, liveLink, videoLink }: Pick<Experience, "gitHubLink" | "liveLink" | "videoLink">) => ({
  repository: validatedHref(gitHubLink),
  live: validatedHref(liveLink),
  video: validatedHref(videoLink),
});

// Turns the gap between a slide's snap and the rail's scroll progress into the layer's
// counter-translation as a percentage of the layer width. snapStep is the normalized progress
// covered by one slide width, so one slide step reaches the maximum offset regardless of how many
// slides the rail holds; distances beyond that clamp and a single-slide rail stays at identity
export const parallaxOffsetPercent = (scrollSnap: number, scrollProgress: number, snapStep: number): number => {
  if (snapStep <= 0) return 0;
  const stepsFromSnap = (scrollProgress - scrollSnap) / snapStep;
  return Number.clamp(stepsFromSnap * PARALLAX_MAX_OFFSET_PERCENT, { minimum: -PARALLAX_MAX_OFFSET_PERCENT, maximum: PARALLAX_MAX_OFFSET_PERCENT });
};

// Bounds prose to `maxLength` user-visible characters, preferring the last word boundary so a
// summary never ends mid-word; shared by meta descriptions, JSON-LD, Twins, and the slider
export const excerpt = (text: string, maxLength: number) => {
  const limit = Math.floor(maxLength);
  if (limit <= 0) return "";

  const chars = graphemes(text);
  if (Array.length(chars) <= limit) return text;

  const budget = Number.max(0, limit - EXCERPT_SUFFIX_LENGTH);
  const cut = Array.take(chars, budget);

  const wordBoundedText = pipe(
    cut,
    Array.findLastIndex((char) => char === " "),
    Option.filter((index) => index > 0),
    Option.map((index) => Array.take(cut, index)),
    Option.getOrElse(() => cut),
    Array.join("")
  );

  return `${String.trimEnd(wordBoundedText)}${EXCERPT_SUFFIX}`;
};
