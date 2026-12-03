// services, features, and other libraries
import { inlineText } from "@/domain/helpers";
import { absoluteUrl } from "@/domain/urls";
import { experienceDescription, experienceIdentity } from "@/features/experience/domain/page-identity";
import { mdIndexEntry, mdLinkedEntry } from "./format";

// types
import type { Experience } from "@/features/experience/domain/models";

// One shared projection behind the two list surfaces: the Twin retrieves the listing, the AI
// index additionally cites the canonical HTML it describes
interface ListingFacts {
  readonly title: string;
  readonly canonical: string;
  readonly twinUrl: string;
  readonly summary: string;
}

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

const listingFacts = (experience: Experience): ListingFacts => {
  const identity = experienceIdentity(experience, SOURCE_LOCALIZER);

  return {
    title: identity.title,
    canonical: identity.canonical,
    twinUrl: absoluteUrl(identity.twinPath),
    summary: `${experienceDescription(experience)} (${inlineText(experience.year)})`,
  };
};

// The Twin's bullet line: the listing plus its summary, no HTML citation
export const twinListing = (experience: Experience): string => {
  const { title, twinUrl, summary } = listingFacts(experience);
  return mdLinkedEntry(title, twinUrl, summary);
};

// The AI index's bullet line: the same listing with the canonical HTML citation appended
export const indexListing = (experience: Experience): string => {
  const { title, canonical, twinUrl, summary } = listingFacts(experience);
  return mdIndexEntry(title, canonical, twinUrl, summary);
};
