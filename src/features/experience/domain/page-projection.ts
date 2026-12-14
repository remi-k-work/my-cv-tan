// services, features, and other libraries
import { inlineText } from "@/domain/helpers";
import { experiencePageAddress } from "@/domain/experience-address";
import { excerpt, experienceHeadline, experienceKeywords, experienceLinks } from "./helpers";
import { experienceImageAlt, experienceScreenshot, experienceSocialImage } from "./images";

// types
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { Experience, ExperiencePageMetadata, ExperiencePageProjection, ExperiencePageReference } from "./models";

// constants
const META_DESCRIPTION_LENGTH = 160;
const LIST_SUMMARY_LENGTH = 320;

// A sentence boundary is a terminator followed by whitespace, so ASP.NET, 2.0, C# and 1.5 stay intact
const FIRST_SENTENCE = /^[\s\S]*?[.!?](?=\s|$)/;

const experiencePageTitle = (experience: Experience, localizer: Localizer) => inlineText(experienceHeadline(experience, localizer.translate));

export const experiencePageReference = (
  experience: Experience,
  localizer: Localizer,
  address: PageAddress = experiencePageAddress(experience.slug)
): ExperiencePageReference => ({
  ...address,
  language: localizer.language,
  title: experiencePageTitle(experience, localizer),
});

// Machine surfaces can pass the catalog's resolved reference instead of projecting its title and address again
const resolveExperiencePageReference = (experience: Experience, localizer: Localizer, reference: PageAddress | ExperiencePageReference) =>
  "title" in reference ? reference : experiencePageReference(experience, localizer, reference);

// The SERP-sized policy shared by the Page head description and the JSON-LD node
const experienceDescription = (experience: Pick<Experience, "txt">) => excerpt(inlineText(experience.txt), META_DESCRIPTION_LENGTH);

// List surfaces keep the first complete sentence; an over-long or unpunctuated sentence receives
// the same word-bounded excerpt directly, without segmenting the prefix twice
const experienceSummary = ({ txt }: Pick<Experience, "txt">) => {
  const text = inlineText(txt);
  return excerpt(FIRST_SENTENCE.exec(text)?.[0] ?? text, LIST_SUMMARY_LENGTH);
};

// Social metadata, JSON-LD and the Twin consume these facts from one projection
export const experiencePageMetadata = (experience: Experience, title: string, { translate }: Localizer): ExperiencePageMetadata => {
  const { imageName } = experience;

  return {
    screenshot: experienceScreenshot(imageName, "a"),
    socialImage: experienceSocialImage(imageName),
    imageAlt: experienceImageAlt(title, translate),
    keywords: experienceKeywords(experience),
    links: experienceLinks(experience),
  };
};

export const experiencePageProjection = (
  experience: Experience,
  localizer: Localizer,
  reference: PageAddress | ExperiencePageReference = experiencePageAddress(experience.slug)
): ExperiencePageProjection => {
  const pageReference = resolveExperiencePageReference(experience, localizer, reference);

  return {
    ...pageReference,
    description: experienceDescription(experience),
    ...experiencePageMetadata(experience, pageReference.title, localizer),
  };
};

// Shared projection for list surfaces; retaining the reference lets a detail Twin reuse the catalog's accepted identity
export const experienceListing = (
  experience: Experience,
  localizer: Localizer,
  reference: PageAddress | ExperiencePageReference = experiencePageAddress(experience.slug)
) => ({
  ...resolveExperiencePageReference(experience, localizer, reference),
  summary: `${experienceSummary(experience)} (${inlineText(experience.year)})`,
});
