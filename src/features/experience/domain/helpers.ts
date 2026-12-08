// services, features, and other libraries
import { Array, HashSet, Number, Option, pipe, Result, String } from "effect";
import { msg } from "gt-i18n";

// types
import type { Localizer } from "@/domain/models";
import type { Experience, ExperienceList } from "./models";
import type { ExperienceScreenshotVariant } from "./constants";

// constants
import { EXCERPT_SUFFIX } from "./constants";

const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const graphemes = (text: string) => Array.map(Array.fromIterable(GRAPHEME_SEGMENTER.segment(text)), ({ segment }) => segment);
const EXCERPT_SUFFIX_LENGTH = graphemes(EXCERPT_SUFFIX).length;

// Locate one experience by slug inside a decoded list (None = clean 404 candidate);
// shared by route loaders and Twins so the lookup can never drift
export const experienceFromList = (experienceList: ExperienceList, slug: string) => Array.findFirst(experienceList, (experience) => experience.slug === slug);

// Localized records share canonical URLs, so every language must publish the same unique slugs
const slugSet = (experiences: ReadonlyArray<Pick<Experience, "slug">>) => HashSet.fromIterable(Array.map(experiences, ({ slug }) => slug));

export const hasUniqueSlugs = (experiences: ReadonlyArray<Pick<Experience, "slug">>) => HashSet.size(slugSet(experiences)) === experiences.length;

export const haveSameExperienceSlugs = (left: ReadonlyArray<Pick<Experience, "slug">>, right: ReadonlyArray<Pick<Experience, "slug">>) => {
  const leftSlugs = slugSet(left);
  const rightSlugs = slugSet(right);

  return (
    HashSet.size(leftSlugs) === left.length &&
    HashSet.size(rightSlugs) === right.length &&
    left.length === right.length &&
    HashSet.isSubset(rightSlugs, leftSlugs)
  );
};

// One-pass split of the mixed list into employment and portfolio projects
export const partitionExperiences = (experienceList: ExperienceList) =>
  Array.partition(experienceList, (experience) => (experience.kind === "employment" ? Result.succeed(experience) : Result.fail(experience)));

const EMPLOYMENT_HEADLINE = msg("{role} at {company}");
const PORTFOLIO_HEADLINE = msg("Portfolio project: {role}");

// Keep headlines consistent across route metadata, JSON-LD, UI headings, and Twins; the English
// source is the same function resolved through SOURCE_LOCALIZER
export const experienceHeadline = (experience: Pick<Experience, "kind" | "role" | "company">, localizer: Localizer) => {
  const { translate } = localizer;

  return experience.kind === "employment"
    ? translate(EMPLOYMENT_HEADLINE, { role: experience.role, company: experience.company })
    : translate(PORTFOLIO_HEADLINE, { role: experience.role });
};

// Every experience image name stays one trimmed URL segment across page and social-card assets
const imagePath = (imageName: string, suffix: string) => `/images/${encodeURIComponent(imageName.trim())}-${suffix}`;

export const experienceImagePath = (imageName: string, suffix: ExperienceScreenshotVariant) => imagePath(imageName, `${suffix}.webp`);
export const experienceSocialImagePath = (imageName: string) => imagePath(imageName, "social.jpg");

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
