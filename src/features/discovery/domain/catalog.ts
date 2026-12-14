// services, features, and other libraries
import { Array, Result } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { experiencePageAddress } from "@/domain/experience-address";
import { experienceListing } from "@/features/experience/domain/page-projection";
import { staticPageAddress } from "@/domain/pages";
import { isCrawlableAddress, isCrawlablePath } from "@/domain/crawl-policy";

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
    label: SOURCE_LOCALIZER.translate(label),
    summary: indexSummary,
  });
});

export const DISCOVERY_DOCUMENTS = Array.filterMap(DOWNLOADABLE_DOCUMENTS, ({ label, path }) =>
  isCrawlablePath(path) ? Result.succeed({ canonical: absoluteUrl(path), label: SOURCE_LOCALIZER.translate(label) }) : Result.failVoid
);

const FIXED_CANONICALS = new Set(Array.map([...DISCOVERY_PAGES, ...DISCOVERY_DOCUMENTS], ({ canonical }) => canonical));

const discoveryExperience = (experience: Experience, address: PageAddress) => {
  const { title: label, ...listing } = experienceListing(experience, SOURCE_LOCALIZER, address);

  return {
    experience,
    ...listing,
    label,
    kind: experience.kind,
  };
};

export type DiscoveryExperience = ReturnType<typeof discoveryExperience>;

// One collision-free source projection feeds Discovery formats and detail Twins from the same accepted records
export const discoveryCatalog = (experienceList: ExperienceList) => {
  const canonicals = new Set(FIXED_CANONICALS);
  // Preserve publication order for lists while giving detail Twins constant-time lookup
  const experiencesBySlug = new Map<string, DiscoveryExperience>();
  const experiences = Array.filterMap(experienceList, (experience) => {
    // Reject noncrawlable addresses and collisions before translating or summarizing
    const address = experiencePageAddress(experience.slug);
    if (!isCrawlableAddress(address) || canonicals.has(address.canonical)) return Result.failVoid;

    canonicals.add(address.canonical);
    const entry = discoveryExperience(experience, address);
    experiencesBySlug.set(experience.slug, entry);
    return Result.succeed(entry);
  });

  return {
    pages: DISCOVERY_PAGES,
    documents: DISCOVERY_DOCUMENTS,
    experiences,
    experiencesBySlug: experiencesBySlug as ReadonlyMap<string, DiscoveryExperience>,
  };
};

export type DiscoveryCatalog = ReturnType<typeof discoveryCatalog>;
