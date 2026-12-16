// services, features, and other libraries
import { experiencePageAddress } from "@/domain/experience-address";
import { experienceListing } from "@/features/experience/domain/page-projection";
import { isCrawlableAddress } from "@/domain/crawl-policy";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// constants
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { DISCOVERY_INVENTORY } from "./inventory";

const discoveryExperience = (experience: Experience, address: PageAddress) => ({
  experience,
  ...experienceListing(experience, SOURCE_LOCALIZER, address),
});

type DiscoveryExperience = ReturnType<typeof discoveryExperience>;

// One crawl-policy-checked Source projection feeds Discovery formats and detail Twins
export const discoveryCatalog = (experienceList: ExperienceList) => {
  // Preserve publication order for lists while giving detail Twins constant-time lookup
  const experiencesBySlug = new Map<string, DiscoveryExperience>();
  const employment: DiscoveryExperience[] = [];
  const projects: DiscoveryExperience[] = [];
  const experiences: DiscoveryExperience[] = [];
  for (const experience of experienceList) {
    // The first occurrence owns its canonical across lists and lookup; duplicates need no address or content projection
    if (experiencesBySlug.has(experience.slug)) continue;

    // Validated slugs exclude fixed routes and dotted public files
    const address = experiencePageAddress(experience.slug);
    if (!isCrawlableAddress(address)) continue;

    const entry = discoveryExperience(experience, address);
    experiences.push(entry);
    experiencesBySlug.set(experience.slug, entry);
    (experience.kind === "employment" ? employment : projects).push(entry);
  }

  return {
    ...DISCOVERY_INVENTORY,
    experiences,
    employment,
    projects,
    experiencesBySlug: experiencesBySlug as ReadonlyMap<string, DiscoveryExperience>,
  };
};

export type DiscoveryCatalog = ReturnType<typeof discoveryCatalog>;
