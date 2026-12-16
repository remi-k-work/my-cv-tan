// services, features, and other libraries
import { Array } from "effect";
import { experienceListing, experiencePageReference } from "@/features/experience/domain/page-projection";
import { projectPublishedExperiences } from "@/features/experience/domain/publication";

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

const discoveryListing = ({ experience, reference }: DiscoveryExperience) => experienceListing(experience, reference);

// One crawl-policy-checked Source projection feeds Discovery formats and detail Twins
export const discoveryCatalog = (experienceList: ExperienceList) => {
  // Address-only documents never project titles; list documents reuse the entries grouped by this publication pass
  const published = projectPublishedExperiences(experienceList, discoveryExperience);
  const experiences = published.all;

  let experiencesBySlug: ReadonlyMap<string, DiscoveryExperience> | undefined;
  const experienceBySlug = (slug: string): DiscoveryExperience | undefined => {
    experiencesBySlug ??= new Map(experiences.map((entry) => [entry.experience.slug, entry]));
    return experiencesBySlug.get(slug);
  };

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

export type DiscoveryCatalog = ReturnType<typeof discoveryCatalog>;
