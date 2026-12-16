// services, features, and other libraries
import { experienceListing, experiencePageReference } from "@/features/experience/domain/page-projection";
import { crawlableExperiences } from "@/features/experience/domain/publication";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { ExperienceListing } from "@/features/experience/domain/page-projection";

// constants
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { DISCOVERY_INVENTORY } from "./inventory";

const discoveryExperience = (experience: Experience, address: PageAddress) => ({
  experience,
  ...experiencePageReference(experience, SOURCE_LOCALIZER, address),
});

type DiscoveryExperience = ReturnType<typeof discoveryExperience>;
interface DiscoveryListings {
  readonly employment: ReadonlyArray<ExperienceListing>;
  readonly projects: ReadonlyArray<ExperienceListing>;
}

// One crawl-policy-checked Source projection feeds Discovery formats and detail Twins
export const discoveryCatalog = (experienceList: ExperienceList) => {
  // Preserve publication order for the sitemap while giving detail Twins constant-time lookup
  const experiencesBySlug = new Map<string, DiscoveryExperience>();
  const experiences: DiscoveryExperience[] = [];
  for (const { experience, address } of crawlableExperiences(experienceList)) {
    const entry = discoveryExperience(experience, address);
    experiences.push(entry);
    experiencesBySlug.set(experience.slug, entry);
  }

  let listings: DiscoveryListings | undefined;
  const experienceListings = (): DiscoveryListings => {
    if (listings !== undefined) return listings;

    const employment: ExperienceListing[] = [];
    const projects: ExperienceListing[] = [];
    for (const entry of experiences) {
      const listing = experienceListing(entry.experience, SOURCE_LOCALIZER, entry);
      (entry.experience.kind === "employment" ? employment : projects).push(listing);
    }

    return (listings = { employment, projects });
  };

  return {
    ...DISCOVERY_INVENTORY,
    experiences,
    experienceListings,
    experiencesBySlug: experiencesBySlug as ReadonlyMap<string, DiscoveryExperience>,
  };
};

export type DiscoveryCatalog = ReturnType<typeof discoveryCatalog>;
