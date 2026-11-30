// services, features, and other libraries
import { Array, HashSet, Number, Option, pipe, Result, String } from "effect";
import { msg } from "gt-i18n";
import { translateFor, translateSource } from "@/lib/gt-translations";

// types
import type { PreferredLanguage } from "@/domain/language";
import type { Translate } from "@/domain/models";
import type { Experience, ExperienceList } from "./models";

// constants
import { EXCERPT_SUFFIX } from "./constants";

const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const graphemes = (text: string) => Array.map(Array.fromIterable(GRAPHEME_SEGMENTER.segment(text)), ({ segment }) => segment);
const EXCERPT_SUFFIX_LENGTH = graphemes(EXCERPT_SUFFIX).length;

// Locate one experience by slug inside a decoded list (None = clean 404 candidate);
// shared by the data service, route loaders and Markdown twins so the lookup can never drift
export const experienceFromList = (experienceList: ExperienceList, slug: string) => Array.findFirst(experienceList, (experience) => experience.slug === slug);

// Employment or portfolio project — the one kind question the HTML head's article section, the
// JSON-LD subject node, the Markdown twin's fact type and the collection grouping all ask; reading
// it from one place keeps a second spelling of "e" from labelling the same experience two ways
export const isEmployment = (experience: Pick<Experience, "type">) => experience.type === "e";

// Localized records share canonical URLs, so every language must publish the same unique slugs
// The invariant reads as set algebra over the two projected lists: each side has to be
// duplicate-free, and the two sides have to be the same set
export const haveSameExperienceSlugs = (left: ReadonlyArray<Pick<Experience, "slug">>, right: ReadonlyArray<Pick<Experience, "slug">>) => {
  const leftSlugs = HashSet.fromIterable(Array.map(left, ({ slug }) => slug));
  const rightSlugs = HashSet.fromIterable(Array.map(right, ({ slug }) => slug));

  return (
    // A set smaller than its source means that language publishes one route twice
    HashSet.size(leftSlugs) === left.length &&
    HashSet.size(rightSlugs) === right.length &&
    left.length === right.length &&
    // Equal counts plus the right set being contained in the left make the two sides one set, so
    // neither language can publish a route the other does not
    HashSet.isSubset(rightSlugs, leftSlugs)
  );
};

// One-pass split of the mixed list into employment ("e") and portfolio projects ("p"):
// the two types are the only kinds of experience, so the split and the `isEmployment`
// predicate above can never disagree; shared so the home sliders, the home JSON-LD
// collections and any future consumer group the two kinds identically
export const partitionExperiences = (experienceList: ExperienceList) =>
  Array.partition(experienceList, (experience) => (isEmployment(experience) ? Result.succeed(experience) : Result.fail(experience)));

// The headline is one English source per kind, registered with `msg`; the dictionary carries the
// translation and GT interpolates the authored role and company back in, so no surface branches on
// the language and Polish never has to be spelled in TypeScript
const EMPLOYMENT_HEADLINE = msg("{role} at {company}");
const PORTFOLIO_HEADLINE = msg("Personal project: {role}");

// Keep headlines consistent across route metadata, JSON-LD, and Markdown twins;
// the kind switch reads the shared predicate so every surface branches the same way
export const experienceHeadlineWith = (translate: Translate, experience: Pick<Experience, "type" | "role" | "company">) =>
  isEmployment(experience)
    ? translate(EMPLOYMENT_HEADLINE, { role: experience.role, company: experience.company })
    : translate(PORTFOLIO_HEADLINE, { role: experience.role });

// The UI convenience: the root loader primed this language before the component rendered
export const experienceHeadline = (experience: Pick<Experience, "type" | "role" | "company">, preferredLanguage: PreferredLanguage) =>
  experienceHeadlineWith(translateFor(preferredLanguage), experience);

// The English source headline for the surfaces that never localize
export const experienceHeadlineSource = (experience: Pick<Experience, "type" | "role" | "company">) => experienceHeadlineWith(translateSource, experience);

// The page and its social card use the same encoded frame path, so an image name stays one URL segment on both surfaces.
export const experienceImagePath = (imageName: string, suffix: "a" | "b" | "c") => `/images/${encodeURIComponent(imageName)}-${suffix}.webp`;

// Bounds prose to `maxLength` user-visible characters, preferring the last word boundary so a
// summary never ends mid-word; shared by meta descriptions, JSON-LD, Markdown twins and the slider.
// The truncation suffix is part of the budget, so the returned summary — ellipsis included — never
// exceeds the limit a search engine or social card enforces.
export const excerpt = (text: string, maxLength: number) => {
  const limit = Math.floor(maxLength);
  if (limit <= 0) return "";

  // Count grapheme clusters so a combining mark or joined emoji stays with its base character.
  const chars = graphemes(text);

  // Return early if text fits within limits
  if (chars.length <= limit) return text;

  // Measure the suffix in the same grapheme units so it cannot push the result past the budget
  const budget = Number.max(0, limit - EXCERPT_SUFFIX_LENGTH);

  // Take the first `budget` graphemes from the left
  const cut = Array.take(chars, budget);

  // Find the boundary and take the prefix in the same grapheme index space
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
