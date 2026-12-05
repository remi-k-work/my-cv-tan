// services, features, and other libraries
import { Array, pipe } from "effect";
import { msg } from "gt-i18n";
import { inlineText } from "@/domain/helpers";
import { absoluteUrl, experiencePath, experienceTwinPath, validatedHref } from "@/domain/urls";
import { excerpt, experienceHeadline, experienceImagePath } from "./helpers";

// types
import type { ImageFacts, Localizer } from "@/domain/models";
import type { Experience, ExperiencePageIdentity, ExperiencePageReference } from "./models";

// constants
import { EXPERIENCE_SCREENSHOT_VARIANTS, META_DESCRIPTION_LENGTH, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "./constants";

const screenshotFacts = (imageName: string, suffix: (typeof EXPERIENCE_SCREENSHOT_VARIANTS)[number]): ImageFacts => ({
  src: absoluteUrl(experienceImagePath(imageName.trim(), suffix)),
  mime: "image/webp",
  width: SCREENSHOT_WIDTH,
  height: SCREENSHOT_HEIGHT,
});

export const experienceScreenshot = (imageName: string): ImageFacts => screenshotFacts(imageName, "a");

export const experienceScreenshots = (imageName: string): ReadonlyArray<ImageFacts> =>
  pipe(
    EXPERIENCE_SCREENSHOT_VARIANTS,
    Array.map((suffix) => screenshotFacts(imageName, suffix))
  );

// Social cards and Twin image facts share the same localized alternative text
const SCREENSHOT_ALT = msg("Screenshot of {title}");

export const experienceImageAlt = (title: string, localizer: Localizer) => localizer.translate(SCREENSHOT_ALT, { title });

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
    twinPath: experienceTwinPath(experience.slug),
    title: inlineText(experienceHeadline(experience, localizer)),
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
