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

const experiencePageTitle = (experience: Experience, localizer: Localizer) => inlineText(experienceHeadline(experience, localizer.translate));

export const experiencePageReference = (experience: Experience, localizer: Localizer): ExperiencePageReference => ({
  ...experiencePageAddress(experience.slug),
  language: localizer.language,
  title: experiencePageTitle(experience, localizer),
});

// One truncation policy for every surface that describes the experience in prose
export const experienceDescription = (experience: Pick<Experience, "txt">) => excerpt(inlineText(experience.txt), META_DESCRIPTION_LENGTH);

// The Experience family's four Page identity facts; the route-owned address supplies the canonical URL
export const experiencePageIdentity = (address: PageAddress<string>, experience: Experience, localizer: Localizer): PageIdentity => ({
  canonical: address.canonical,
  title: experiencePageTitle(experience, localizer),
  description: experienceDescription(experience),
  language: localizer.language,
});

export const experiencePageProjection = (experience: Experience, localizer: Localizer): ExperiencePageProjection => ({
  ...experiencePageReference(experience, localizer),
  description: experienceDescription(experience),
  screenshot: experienceScreenshot(experience.imageName, "a"),
});

// Shared projection of an Experience for list surfaces (Twins and the AI index)
export const experienceListing = (experience: Experience, localizer: Localizer) => {
  const { title, canonical, twinUrl } = experiencePageReference(experience, localizer);

  return { title, canonical, twinUrl, summary: `${experienceDescription(experience)} (${inlineText(experience.year)})` };
};
