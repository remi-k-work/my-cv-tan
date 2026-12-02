// services, features, and other libraries
import { Array, Option, String, pipe } from "effect";
import { msg } from "gt-i18n";
import { inlineText } from "@/domain/helpers";
import { absoluteUrl, experiencePath, experienceTwinPath, validatedHref } from "@/domain/urls";
import { excerpt, experienceHeadline, experienceImagePath, isEmployment } from "./helpers";

// types
import type { ImageFacts, Localizer, Translate } from "@/domain/models";
import type { SiteLanguage } from "@/domain/language";
import type { Experience, ExperienceIdentity, ExperiencePageIdentity, ExperienceSection } from "./models";

// constants
import { SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "./constants";
import { META_DESCRIPTION_LENGTH } from "@/domain/constants";

// An empty image name means "no screenshot"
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

// Social cards and Twin image facts share the same localized alternative text
const SCREENSHOT_ALT = msg("Screenshot of {title}");
const imageAltWith = (translate: Translate, title: string) => translate(SCREENSHOT_ALT, { title });

export const experienceImageAlt = (title: string, localizer: Localizer) => imageAltWith(localizer.translate, title);

// Single source of truth for experience section classification shared across Open Graph and JSON-LD
export const experienceSection = (experience: Pick<Experience, "type">): ExperienceSection => (isEmployment(experience) ? "employment" : "portfolio");

// Normalizes whitespace before deduplicating so HTML JSON-LD keywords and Twin skills stay identical
export const experienceKeywords = ({ skillsUsed }: Pick<Experience, "skillsUsed">): ReadonlyArray<string> =>
  pipe(skillsUsed, Array.map(inlineText), Array.filter(String.isNonEmpty), Array.dedupe);

// Validates authored external URLs once so JSON-LD and Twins enforce identical destination safety
export const experienceLinks = ({ gitHubLink, liveLink, videoLink }: Pick<Experience, "gitHubLink" | "liveLink" | "videoLink">) => ({
  repository: validatedHref(gitHubLink),
  live: validatedHref(liveLink),
  video: validatedHref(videoLink),
});

const identityOf = (experience: Experience, language: SiteLanguage, title: string): ExperienceIdentity => {
  const path = experiencePath(experience.slug);

  return {
    language,
    path,
    canonical: absoluteUrl(path),
    twinPath: experienceTwinPath(experience.slug),
    title,
  };
};

export const experienceIdentity = (experience: Experience, localizer: Localizer): ExperienceIdentity =>
  identityOf(experience, localizer.language, inlineText(experienceHeadline(experience, localizer)));

// One truncation policy for every surface that describes the experience in prose
export const experienceDescription = (experience: Pick<Experience, "txt">) => excerpt(inlineText(experience.txt), META_DESCRIPTION_LENGTH);

const pageIdentityOf = (identity: ExperienceIdentity, experience: Experience): ExperiencePageIdentity => ({
  ...identity,
  experience,
  description: experienceDescription(experience),
  screenshot: experienceScreenshot(experience.imageName),
});

export const experiencePageIdentity = (experience: Experience, localizer: Localizer): ExperiencePageIdentity =>
  pageIdentityOf(experienceIdentity(experience, localizer), experience);
