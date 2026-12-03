// services, features, and other libraries
import { inlineText } from "@/domain/helpers";
import { absoluteUrl } from "@/domain/urls";
import { experienceDescription, experienceIdentity } from "@/features/experience/domain/page-identity";
import { mdIndexEntry, mdLinkedEntry } from "./format";

// types
import type { Experience } from "@/features/experience/domain/models";

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

// One Experience listing for both English machine documents: the Twin retrieves it, the AI index
// also cites the canonical HTML it describes
export const experienceListing = (experience: Experience, { cite }: { readonly cite: boolean }): string => {
  const identity = experienceIdentity(experience, SOURCE_LOCALIZER);
  const summary = `${experienceDescription(experience)} (${inlineText(experience.year)})`;
  const twinUrl = absoluteUrl(identity.twinPath);

  return cite ? mdIndexEntry(identity.title, identity.canonical, twinUrl, summary) : mdLinkedEntry(identity.title, twinUrl, summary);
};
