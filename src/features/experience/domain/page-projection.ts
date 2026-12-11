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
const LIST_SUMMARY_LENGTH = 320;

// A sentence boundary is a terminator followed by whitespace, so ASP.NET, 2.0, C# and 1.5 stay intact
const FIRST_SENTENCE = /^[\s\S]*?[.!?](?=\s|$)/;

const experiencePageTitle = (experience: Experience, localizer: Localizer) => inlineText(experienceHeadline(experience, localizer.translate));

export const experiencePageReference = (experience: Experience, localizer: Localizer): ExperiencePageReference => ({
  ...experiencePageAddress(experience.slug),
  language: localizer.language,
  title: experiencePageTitle(experience, localizer),
});

// The SERP-sized policy shared by the Page head description and the JSON-LD node
const experienceDescription = (experience: Pick<Experience, "txt">) => excerpt(inlineText(experience.txt), META_DESCRIPTION_LENGTH);

// List surfaces have room for a whole clause; keep the first complete sentence, or fall back to the
// same word-bounded excerpt when it overruns the budget or the description has no terminator
const experienceSummary = ({ txt }: Pick<Experience, "txt">) => {
  const text = inlineText(txt);
  const sentence = FIRST_SENTENCE.exec(text)?.[0];

  return sentence !== undefined && excerpt(sentence, LIST_SUMMARY_LENGTH) === sentence ? sentence : excerpt(text, LIST_SUMMARY_LENGTH);
};

// The Experience family's four Page identity facts; the route-owned address supplies the canonical URL
export const experiencePageIdentity = (address: PageAddress, experience: Experience, localizer: Localizer): PageIdentity => ({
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

  return { title, canonical, twinUrl, summary: `${experienceSummary(experience)} (${inlineText(experience.year)})` };
};
