// services, features, and other libraries
import { Array, Result } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { experiencePageAddress } from "@/domain/experience-address";
import { experienceListing } from "@/features/experience/domain/page-projection";
import { staticPageAddress } from "@/domain/pages";
import { isCrawlableAddress, isCrawlablePath } from "./crawl-policy";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

// Every advertised fixed entry passes the same crawl policy rendered by robots.txt
export const DISCOVERY_PAGES = Array.filterMap(STATIC_PAGE_PATHS, (path) => {
  const address = staticPageAddress(path);
  if (!isCrawlableAddress(address)) return Result.failVoid;

  const { label, indexSummary } = STATIC_PAGES[path];
  return Result.succeed({
    canonical: address.canonical,
    twinUrl: address.twinUrl,
    title: SOURCE_LOCALIZER.translate(label),
    summary: indexSummary,
  });
});

export const DISCOVERY_DOCUMENTS = Array.filterMap(DOWNLOADABLE_DOCUMENTS, ({ label, path }) =>
  isCrawlablePath(path) ? Result.succeed({ canonical: absoluteUrl(path), label: SOURCE_LOCALIZER.translate(label) }) : Result.failVoid
);

const discoveryExperience = (experience: Experience, address: PageAddress) => ({
  experience,
  ...experienceListing(experience, SOURCE_LOCALIZER, address),
});

export type DiscoveryExperience = ReturnType<typeof discoveryExperience>;

// One crawl-policy-checked Source projection feeds Discovery formats and detail Twins
export const discoveryCatalog = (experienceList: ExperienceList) => {
  // Preserve publication order for lists while giving detail Twins constant-time lookup
  const experiencesBySlug = new Map<string, DiscoveryExperience>();
  const employment: DiscoveryExperience[] = [];
  const projects: DiscoveryExperience[] = [];
  const experiences: DiscoveryExperience[] = [];
  for (const experience of experienceList) {
    // Validated Experience assets already have unique slugs that exclude fixed routes and dotted public files
    const address = experiencePageAddress(experience.slug);
    if (!isCrawlableAddress(address)) continue;

    const entry = discoveryExperience(experience, address);
    experiences.push(entry);
    experiencesBySlug.set(experience.slug, entry);
    (experience.kind === "employment" ? employment : projects).push(entry);
  }

  return {
    pages: DISCOVERY_PAGES,
    documents: DISCOVERY_DOCUMENTS,
    experiences,
    employment,
    projects,
    experiencesBySlug: experiencesBySlug as ReadonlyMap<string, DiscoveryExperience>,
  };
};

export type DiscoveryCatalog = ReturnType<typeof discoveryCatalog>;
