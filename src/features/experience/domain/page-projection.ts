// services, features, and other libraries
import { inlineText } from "@/domain/helpers";
import { experiencePageAddress } from "@/domain/experience-address";
import { excerpt, experienceHeadline } from "./helpers";
import { experienceScreenshot } from "./images";

// types
import type { Localizer, PageIdentity } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { Experience, ExperiencePageProjection, ExperiencePageReference } from "./models";

// constants
const META_DESCRIPTION_LENGTH = 160;

export const experiencePageReference = (experience: Experience, localizer: Localizer): ExperiencePageReference => ({
  ...experiencePageAddress(experience.slug),
  language: localizer.language,
  title: inlineText(experienceHeadline(experience, localizer.translate)),
});

// One truncation policy for every surface that describes the experience in prose
export const experienceDescription = (experience: Pick<Experience, "txt">) => excerpt(inlineText(experience.txt), META_DESCRIPTION_LENGTH);

// The Experience family's four Page identity facts, sourced through the same reference the other surfaces read
export const experiencePageIdentity = (address: PageAddress<string>, experience: Experience, localizer: Localizer): PageIdentity => {
  const { title, language } = experiencePageReference(experience, localizer);

  return { canonical: address.canonical, title, description: experienceDescription(experience), language };
};

export const experiencePageProjection = (experience: Experience, localizer: Localizer): ExperiencePageProjection => ({
  ...experiencePageReference(experience, localizer),
  experience,
  description: experienceDescription(experience),
  screenshot: experienceScreenshot(experience.imageName, "a"),
});

// Shared projection of an Experience for list surfaces (Twins and the AI index)
export const experienceListing = (experience: Experience, localizer: Localizer) => {
  const { title, canonical, twinUrl } = experiencePageReference(experience, localizer);

  return { title, canonical, twinUrl, summary: `${experienceDescription(experience)} (${inlineText(experience.year)})` };
};
