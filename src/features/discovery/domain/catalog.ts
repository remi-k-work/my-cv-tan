// services, features, and other libraries
import { Array, Record } from "effect";
import { experienceListing, experiencePageReference } from "@/features/experience/domain/page-projection";
import { projectPublishedExperiences } from "@/features/experience/domain/publication";

// types
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { ExperienceListing } from "@/features/experience/domain/page-projection";
import type { PageAddress } from "@/domain/page-addresses";

// constants
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { DISCOVERY_INVENTORY } from "./inventory";

interface DiscoveryExperience {
  readonly experience: Experience;
  readonly address: PageAddress;
}

const discoveryExperience = (experience: Experience, address: PageAddress): DiscoveryExperience => ({ experience, address });

interface DiscoveryListings {
  readonly employment: ReadonlyArray<ExperienceListing>;
  readonly projects: ReadonlyArray<ExperienceListing>;
}

const discoveryListing = ({ experience, address }: DiscoveryExperience) =>
  experienceListing(experience, experiencePageReference(experience, SOURCE_LOCALIZER, address));

// One crawl-policy-checked Source projection feeds Discovery formats and detail Twins
export const discoveryCatalog = (experienceList: ExperienceList) => {
  // Address-only documents never project titles; list documents share one title-and-summary pass per family
  const published = projectPublishedExperiences(experienceList, discoveryExperience);
  const experiences = published.all;

  const experiencesBySlug = Record.fromEntries(Array.map(experiences, (entry) => [entry.experience.slug, entry] as const));
  const experienceBySlug = (slug: string) => Record.get(experiencesBySlug, slug);

  let listings: DiscoveryListings | undefined;
  const experienceListings = (): DiscoveryListings =>
    (listings ??= {
      employment: Array.map(published.employment, discoveryListing),
      projects: Array.map(published.portfolio, discoveryListing),
    });

  return {
    ...DISCOVERY_INVENTORY,
    experiences,
    experienceBySlug,
    experienceListings,
  };
};

export type DiscoveryProjection = ReturnType<typeof discoveryCatalog>;
