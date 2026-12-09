// services, features, and other libraries
import { inlineText } from "@/domain/helpers";
import { pageAddress } from "@/domain/page-addresses";
import { experiencePath, experienceTwinPath } from "@/domain/urls";
import { excerpt, experienceHeadline } from "./helpers";
import { experienceScreenshot } from "./images";

// types
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { Experience, ExperiencePageProjection, ExperiencePageReference } from "./models";

// constants
import { EXPERIENCE_SCREENSHOT_VARIANTS } from "./images";

const META_DESCRIPTION_LENGTH = 160;

export const experiencePageAddress = (slug: string): PageAddress<string> => pageAddress(experiencePath(slug), experienceTwinPath(slug));

export const experiencePageReference = (experience: Experience, localizer: Localizer): ExperiencePageReference => ({
  ...experiencePageAddress(experience.slug),
  language: localizer.language,
  title: inlineText(experienceHeadline(experience, localizer.translate)),
});

// One truncation policy for every surface that describes the experience in prose
export const experienceDescription = (experience: Pick<Experience, "txt">) => excerpt(inlineText(experience.txt), META_DESCRIPTION_LENGTH);

export const experiencePageProjection = (experience: Experience, localizer: Localizer): ExperiencePageProjection => ({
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
    twinUrl: reference.twinUrl,
    summary: `${experienceDescription(experience)} (${inlineText(experience.year)})`,
  };
};
