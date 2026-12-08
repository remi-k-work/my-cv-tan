// services, features, and other libraries
import { Array, pipe } from "effect";
import { msg } from "gt-i18n";
import { inlineText } from "@/domain/helpers";
import { absoluteUrl, experiencePath, validatedHref } from "@/domain/urls";
import { excerpt, experienceHeadline, experienceImagePath, experienceSocialImagePath } from "./helpers";

// types
import type { ImageFacts, Localizer, Translate } from "@/domain/models";
import type { Experience, ExperiencePageIdentity, ExperiencePageReference } from "./models";

// constants
import { SOCIAL_IMAGE_SIZE } from "@/domain/constants";
import { EXPERIENCE_SCREENSHOT_VARIANTS, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "./constants";

const META_DESCRIPTION_LENGTH = 160;

const screenshotFacts = (imageName: string, suffix: (typeof EXPERIENCE_SCREENSHOT_VARIANTS)[number]): ImageFacts => ({
  src: absoluteUrl(experienceImagePath(imageName, suffix)),
  mime: "image/webp",
  width: SCREENSHOT_WIDTH,
  height: SCREENSHOT_HEIGHT,
});

const experienceScreenshot = (imageName: string): ImageFacts => screenshotFacts(imageName, "a");

export const experienceScreenshots = (imageName: string): ReadonlyArray<ImageFacts> =>
  Array.map(EXPERIENCE_SCREENSHOT_VARIANTS, (suffix) => screenshotFacts(imageName, suffix));

// Social crawlers receive a dedicated JPEG card; in-page images and JSON-LD retain the full WebP frame
export const experienceSocialImage = (imageName: string): ImageFacts => ({
  src: absoluteUrl(experienceSocialImagePath(imageName)),
  mime: "image/jpeg",
  ...SOCIAL_IMAGE_SIZE,
});

// Social cards and Twin image facts share the same localized alternative text
const SCREENSHOT_ALT = msg("Screenshot of {title}");

export const experienceImageAlt = (title: string, translate: Translate) => translate(SCREENSHOT_ALT, { title });

// Normalizes whitespace before deduplicating so HTML JSON-LD keywords and Twin skills stay identical
export const experienceKeywords = ({ skillsUsed }: Pick<Experience, "skillsUsed">): Array.NonEmptyReadonlyArray<string> =>
  pipe(skillsUsed, Array.map(inlineText), Array.dedupe);

// Validates authored external URLs once so JSON-LD and Twins enforce identical destination safety
export const experienceLinks = ({ gitHubLink, liveLink, videoLink }: Pick<Experience, "gitHubLink" | "liveLink" | "videoLink">) => ({
  repository: validatedHref(gitHubLink),
  live: validatedHref(liveLink),
  video: validatedHref(videoLink),
});

export const experiencePageReference = (experience: Experience, localizer: Localizer): ExperiencePageReference => {
  const path = experiencePath(experience.slug);

  return {
    language: localizer.language,
    path,
    canonical: absoluteUrl(path),
    twinPath: `${path}.md`,
    title: inlineText(experienceHeadline(experience, localizer.translate)),
  };
};

// One truncation policy for every surface that describes the experience in prose
export const experienceDescription = (experience: Pick<Experience, "txt">) => excerpt(inlineText(experience.txt), META_DESCRIPTION_LENGTH);

export const experiencePageIdentity = (experience: Experience, localizer: Localizer): ExperiencePageIdentity => ({
  ...experiencePageReference(experience, localizer),
  experience,
  description: experienceDescription(experience),
  screenshot: experienceScreenshot(experience.imageName),
});

// Shared projection of an Experience for list surfaces (Twins and the AI index)
export const experienceListing = (experience: Experience, localizer: Localizer) => {
  const reference = experiencePageReference(experience, localizer);

  return {
    title: reference.title,
    canonical: reference.canonical,
    twinUrl: absoluteUrl(reference.twinPath),
    summary: `${experienceDescription(experience)} (${inlineText(experience.year)})`,
  };
};
