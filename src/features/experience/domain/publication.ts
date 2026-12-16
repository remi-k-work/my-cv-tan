// services, features, and other libraries
import { isCrawlableAddress } from "@/domain/crawl-policy";
import { experiencePageAddress } from "@/domain/experience-address";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { Experience, ExperienceList } from "./models";

export interface ExperiencePublication<Entry> {
  readonly all: ReadonlyArray<Entry>;
  readonly employment: ReadonlyArray<Entry>;
  readonly portfolio: ReadonlyArray<Entry>;
}

// One publication pass owns deduplication, Crawl policy, authored order and kind grouping for every public Experience surface
export const projectPublishedExperiences = <Entry>(
  experienceList: ExperienceList,
  project: (experience: Experience, address: PageAddress) => Entry
): ExperiencePublication<Entry> => {
  const all: Entry[] = [];
  const employment: Entry[] = [];
  const portfolio: Entry[] = [];
  const slugs = new Set<string>();

  for (const experience of experienceList) {
    if (slugs.has(experience.slug)) continue;

    const address = experiencePageAddress(experience.slug);
    if (!isCrawlableAddress(address)) continue;

    slugs.add(experience.slug);
    const entry = project(experience, address);
    all.push(entry);
    (experience.kind === "employment" ? employment : portfolio).push(entry);
  }

  return { all, employment, portfolio };
};
