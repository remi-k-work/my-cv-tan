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
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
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

// URL parsing removes dot segments, so raw string comparison would let "." and ".." alias the home page
const publishedUrl = (url: string) => new URL(url).href;

// Reserve both representations of every fixed page, plus the legacy route whose redirect must never become an Experience canonical
const FIXED_PUBLISHED_URLS = new Set(
  Array.map(
    [
      ...Array.flatMap(DISCOVERY_PAGES, ({ canonical, twinUrl }) => [canonical, twinUrl]),
      ...Array.map(DISCOVERY_DOCUMENTS, ({ canonical }) => canonical),
      absoluteUrl("/exp"),
      ROBOTS_URL,
      SITEMAP_URL,
      AI_INDEX.url,
    ],
    publishedUrl
  )
);

const discoveryExperience = (experience: Experience, address: PageAddress) => ({
  experience,
  ...experienceListing(experience, SOURCE_LOCALIZER, address),
});

export type DiscoveryExperience = ReturnType<typeof discoveryExperience>;

// One collision-free source projection feeds Discovery formats and detail Twins from the same accepted records
export const discoveryCatalog = (experienceList: ExperienceList) => {
  const publishedUrls = new Set(FIXED_PUBLISHED_URLS);
  // Preserve publication order for lists while giving detail Twins constant-time lookup
  const experiencesBySlug = new Map<string, DiscoveryExperience>();
  const employment: DiscoveryExperience[] = [];
  const projects: DiscoveryExperience[] = [];
  const experiences = Array.filterMap(experienceList, (experience) => {
    // Reject noncrawlable addresses and either Surface's collisions before translating or summarizing
    const address = experiencePageAddress(experience.slug);
    if (!isCrawlableAddress(address)) return Result.failVoid;

    const canonical = publishedUrl(address.canonical);
    const twinUrl = publishedUrl(address.twinUrl);
    if (publishedUrls.has(canonical) || publishedUrls.has(twinUrl)) return Result.failVoid;

    publishedUrls.add(canonical);
    publishedUrls.add(twinUrl);
    const entry = discoveryExperience(experience, address);
    experiencesBySlug.set(experience.slug, entry);
    (experience.kind === "employment" ? employment : projects).push(entry);
    return Result.succeed(entry);
  });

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
