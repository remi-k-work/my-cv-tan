// services, features, and other libraries
import { experienceListing, experiencePageReference } from "@/features/experience/domain/page-projection";
import { crawlableExperiences } from "@/features/experience/domain/publication";

// types
import type { Experience, ExperienceList, ExperiencePageReference } from "@/features/experience/domain/models";
import type { ExperienceListing } from "@/features/experience/domain/page-projection";
import type { PageAddress } from "@/domain/page-addresses";

// constants
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { DISCOVERY_INVENTORY } from "./inventory";

interface DiscoveryExperience {
  readonly experience: Experience;
  readonly address: PageAddress;
  readonly reference: ExperiencePageReference;
}

const discoveryExperience = (experience: Experience, address: PageAddress): DiscoveryExperience => {
  let reference: ExperiencePageReference | undefined;

  return {
    experience,
    address,
    // Sitemaps need only the address and image facts; list documents and Twins share the title projection on demand
    get reference() {
      return (reference ??= experiencePageReference(experience, SOURCE_LOCALIZER, address));
    },
  };
};
interface DiscoveryListings {
  readonly employment: ReadonlyArray<ExperienceListing>;
  readonly projects: ReadonlyArray<ExperienceListing>;
}

// One crawl-policy-checked Source projection feeds Discovery formats and detail Twins
export const discoveryCatalog = (experienceList: ExperienceList) => {
  // Preserve publication order without projecting titles that address-only documents never read
  const experiences: DiscoveryExperience[] = [];
  for (const { experience, address } of crawlableExperiences(experienceList)) {
    experiences.push(discoveryExperience(experience, address));
  }

  let experiencesBySlug: ReadonlyMap<string, DiscoveryExperience> | undefined;
  const experienceBySlug = (slug: string): DiscoveryExperience | undefined => {
    experiencesBySlug ??= new Map(experiences.map((entry) => [entry.experience.slug, entry]));
    return experiencesBySlug.get(slug);
  };

  let listings: DiscoveryListings | undefined;
  const experienceListings = (): DiscoveryListings => {
    if (listings !== undefined) return listings;

    const employment: ExperienceListing[] = [];
    const projects: ExperienceListing[] = [];
    for (const entry of experiences) {
      const listing = experienceListing(entry.experience, entry.reference);
      (entry.experience.kind === "employment" ? employment : projects).push(listing);
    }

    return (listings = { employment, projects });
  };

  return {
    ...DISCOVERY_INVENTORY,
    experiences,
    experienceBySlug,
    experienceListings,
  };
};

export type DiscoveryCatalog = ReturnType<typeof discoveryCatalog>;
