// services, features, and other libraries
import { inlineText } from "@/domain/helpers";
import { absoluteUrl } from "@/domain/urls";
import { experienceDescription, experiencePageReference } from "@/features/experience/domain/page-identity";
import { mdAiIndexEntry, mdLinkedEntry } from "./format";

// types
import type { Experience } from "@/features/experience/domain/models";

interface ExperienceListing {
  readonly title: string;
  readonly canonical: string;
  readonly twinUrl: string;
  readonly summary: string;
}

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

const experienceListing = (experience: Experience): ExperienceListing => {
  const reference = experiencePageReference(experience, SOURCE_LOCALIZER);

  return {
    title: reference.title,
    canonical: reference.canonical,
    twinUrl: absoluteUrl(reference.twinPath),
    summary: `${experienceDescription(experience)} (${inlineText(experience.year)})`,
  };
};

// The Twin's bullet line: the listing plus its summary, no HTML citation
export const twinListing = (experience: Experience): string => {
  const { title, twinUrl, summary } = experienceListing(experience);
  return mdLinkedEntry(title, twinUrl, summary);
};

// The AI index's bullet line: the same listing with the canonical HTML citation appended
export const aiIndexListing = (experience: Experience): string => {
  const { title, canonical, twinUrl, summary } = experienceListing(experience);
  return mdAiIndexEntry(title, canonical, twinUrl, summary);
};
