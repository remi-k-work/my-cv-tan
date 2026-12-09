// services, features, and other libraries
import { inlineText } from "@/domain/helpers";
import { absoluteUrl, experiencePath } from "@/domain/urls";
import { excerpt, experienceHeadline } from "./helpers";
import { experienceScreenshot } from "./images";

// types
import type { Localizer } from "@/domain/models";
import type { Experience, ExperiencePageIdentity, ExperiencePageReference } from "./models";

// constants
import { EXPERIENCE_SCREENSHOT_VARIANTS } from "./images";

const META_DESCRIPTION_LENGTH = 160;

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
  screenshot: experienceScreenshot(experience.imageName, EXPERIENCE_SCREENSHOT_VARIANTS[0]),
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
