// services, features, and other libraries
import { Array, HashSet, Number, Option, pipe, Result, String } from "effect";
import { msg } from "gt-i18n";
import { sourceTranslate } from "@/lib/gt-translations";

// types
import type { Translate } from "@/domain/models";
import type { Experience, ExperienceList } from "./models";

// constants
import { EXCERPT_SUFFIX } from "./constants";

const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const graphemes = (text: string) => Array.map(Array.fromIterable(GRAPHEME_SEGMENTER.segment(text)), ({ segment }) => segment);
const EXCERPT_SUFFIX_LENGTH = graphemes(EXCERPT_SUFFIX).length;

// Locate one experience by slug inside a decoded list (None = clean 404 candidate);
// shared by route loaders and Twins so the lookup can never drift
export const experienceFromList = (experienceList: ExperienceList, slug: string) => Array.findFirst(experienceList, (experience) => experience.slug === slug);

// Employment or portfolio project — the one kind question the HTML head's article section, the
// JSON-LD subject node, the Twin's fact type and the collection grouping all ask
export const isEmployment = (experience: Pick<Experience, "type">) => experience.type === "e";

// Localized records share canonical URLs, so every language must publish the same unique slugs
export const hasUniqueSlugs = (experiences: ReadonlyArray<Pick<Experience, "slug">>) =>
  HashSet.size(HashSet.fromIterable(Array.map(experiences, ({ slug }) => slug))) === experiences.length;

export const haveSameExperienceSlugs = (left: ReadonlyArray<Pick<Experience, "slug">>, right: ReadonlyArray<Pick<Experience, "slug">>) => {
  const leftSlugs = HashSet.fromIterable(Array.map(left, ({ slug }) => slug));
  const rightSlugs = HashSet.fromIterable(Array.map(right, ({ slug }) => slug));

  return (
    HashSet.size(leftSlugs) === left.length &&
    HashSet.size(rightSlugs) === right.length &&
    left.length === right.length &&
    HashSet.isSubset(rightSlugs, leftSlugs)
  );
};

// One-pass split of the mixed list into employment ("e") and portfolio projects ("p")
export const partitionExperiences = (experienceList: ExperienceList) =>
  Array.partition(experienceList, (experience) => (isEmployment(experience) ? Result.succeed(experience) : Result.fail(experience)));

const EMPLOYMENT_HEADLINE = msg("{role} at {company}");
const PORTFOLIO_HEADLINE = msg("Portfolio project: {role}");

// Keep headlines consistent across route metadata, JSON-LD, UI headings, and Twins
export const experienceHeadlineWith = (translate: Translate, experience: Pick<Experience, "type" | "role" | "company">) =>
  isEmployment(experience)
    ? translate(EMPLOYMENT_HEADLINE, { role: experience.role, company: experience.company })
    : translate(PORTFOLIO_HEADLINE, { role: experience.role });

// The English source headline for the surfaces that never localize
export const sourceExperienceHeadline = (experience: Pick<Experience, "type" | "role" | "company">) => experienceHeadlineWith(sourceTranslate, experience);

// The page and its social card use the same encoded frame path, so an image name stays one URL segment on both surfaces
export const experienceImagePath = (imageName: string, suffix: "a" | "b" | "c") => `/images/${encodeURIComponent(imageName)}-${suffix}.webp`;

// Bounds prose to `maxLength` user-visible characters, preferring the last word boundary so a
// summary never ends mid-word; shared by meta descriptions, JSON-LD, Twins, and the slider
export const excerpt = (text: string, maxLength: number) => {
  const limit = Math.floor(maxLength);
  if (limit <= 0) return "";

  const chars = graphemes(text);
  if (chars.length <= limit) return text;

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
