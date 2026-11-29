// Shared experience projections keep stable identity, narrative content and head-only image facts
// aligned without making each consumer compute metadata it does not publish

// services, features, and other libraries
import { Array, Option, String, pipe } from "effect";
import { msg } from "gt-i18n";
import { translateFor } from "@/lib/gt-translations";
import { absoluteUrl, experienceMarkdownPath, experiencePath, validatedHref } from "@/domain/urls";
import { excerpt, experienceHeadline, experienceImagePath, isEmployment } from "./helpers";

// types
import type { ImageFacts } from "@/domain/models";
import type { Experience, ExperienceIdentity, ExperienceIdentityInput, ExperienceSection, ExperienceSeo } from "./models";

// constants
import { SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "./constants";
import { META_DESCRIPTION_LENGTH } from "@/domain/constants";

// An empty image name means "no screenshot", so the whole check is one lift into Option: the
// ternary it replaces had to spell both constructors and split the decision across two branches
export const experienceScreenshot = (imageName: string): Option.Option<ImageFacts> =>
  pipe(
    String.trim(imageName),
    Option.liftPredicate(String.isNonEmpty),
    Option.map((name): ImageFacts => ({
      src: absoluteUrl(experienceImagePath(name, "a")),
      mime: "image/webp",
      width: SCREENSHOT_WIDTH,
      height: SCREENSHOT_HEIGHT,
    }))
  );

// Social cards and Markdown image facts share the same localized alternative text, written once in
// English and interpolated with the headline the card already shows
const SCREENSHOT_ALT = msg("Screenshot of {title}");
export const experienceImageAlt = (title: string, preferredLanguage: ExperienceIdentity["preferredLanguage"]) =>
  translateFor(preferredLanguage)(SCREENSHOT_ALT, { title });

// Single source of truth for experience section classification shared across Open Graph and JSON-LD
export const experienceSection = (experience: Pick<Experience, "type">): ExperienceSection => (isEmployment(experience) ? "employment" : "portfolio");

// Search snippets and single-line frontmatter facts collapse layout whitespace to single spaces
export const inlineText = (value: string) => pipe(value, String.replace(/\s+/g, " "), String.trim);

// Normalizes whitespace before deduplicating so HTML JSON-LD keywords and Markdown skills stay identical
export const experienceKeywords = ({ skillsUsed }: Pick<Experience, "skillsUsed">): ReadonlyArray<string> =>
  pipe(skillsUsed, Array.map(inlineText), Array.filter(String.isNonEmpty), Array.dedupe);

// Validates authored external URLs once so JSON-LD and Markdown twins enforce identical destination safety
export const experienceLinks = ({ gitHubLink, liveLink, videoLink }: Pick<Experience, "gitHubLink" | "liveLink" | "videoLink">) => ({
  repository: validatedHref(gitHubLink),
  live: validatedHref(liveLink),
  video: validatedHref(videoLink),
});

export const experienceIdentity = ({ experience, preferredLanguage }: ExperienceIdentityInput): ExperienceIdentity => {
  const path = experiencePath(experience.slug);

  return {
    preferredLanguage,
    path,
    canonical: absoluteUrl(path),
    markdownPath: experienceMarkdownPath(experience.slug),
    title: inlineText(experienceHeadline(experience, preferredLanguage)),
  };
};

export const experienceSeo = (input: ExperienceIdentityInput): ExperienceSeo => ({
  ...experienceIdentity(input),
  experience: input.experience,
  description: excerpt(inlineText(input.experience.txt), META_DESCRIPTION_LENGTH),
  screenshot: experienceScreenshot(input.experience.imageName),
});
