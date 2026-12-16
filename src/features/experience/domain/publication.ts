// services, features, and other libraries
import { isCrawlableAddress } from "@/domain/crawl-policy";
import { experiencePageAddress } from "@/domain/experience-address";

// types
import type { ExperienceList } from "./models";

// Every public Experience surface accepts the same first occurrence and resolves its address only once
export const crawlableExperiences = function* (experienceList: ExperienceList) {
  const slugs = new Set<string>();

  for (const experience of experienceList) {
    if (slugs.has(experience.slug)) continue;

    const address = experiencePageAddress(experience.slug);
    if (!isCrawlableAddress(address)) continue;

    slugs.add(experience.slug);
    yield { experience, address } as const;
  }
};
