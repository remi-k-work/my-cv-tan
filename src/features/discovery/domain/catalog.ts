// services, features, and other libraries
import { experienceListing, experiencePageReference } from "@/features/experience/domain/page-projection";
import { crawlableExperiences } from "@/features/experience/domain/publication";

// types
import type { Experience, ExperienceList, ExperiencePageReference } from "@/features/experience/domain/models";
import type { ExperienceListing } from "@/features/experience/domain/page-projection";

// constants
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { DISCOVERY_INVENTORY } from "./inventory";

type DiscoveryExperience = ExperiencePageReference & { readonly experience: Experience };
interface DiscoveryListings {
  readonly employment: ReadonlyArray<ExperienceListing>;
  readonly projects: ReadonlyArray<ExperienceListing>;
}

// One crawl-policy-checked Source projection feeds Discovery formats and detail Twins
export const discoveryCatalog = (experienceList: ExperienceList) => {
  // Preserve publication order without allocating projections that individual Discovery formats never read
  const experiences: DiscoveryExperience[] = [];
  for (const { experience, address } of crawlableExperiences(experienceList)) {
    experiences.push({ experience, ...experiencePageReference(experience, SOURCE_LOCALIZER, address) });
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
      const listing = experienceListing(entry.experience, entry);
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
