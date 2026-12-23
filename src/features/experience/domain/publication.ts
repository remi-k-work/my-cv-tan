// services, features, and other libraries
import { Array, HashSet } from "effect";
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

type PublicationAccumulator<Entry> = {
  readonly slugs: HashSet.HashSet<string>;
  readonly all: ReadonlyArray<Entry>;
  readonly employment: ReadonlyArray<Entry>;
  readonly portfolio: ReadonlyArray<Entry>;
};

// One publication pass owns deduplication, Crawl policy, authored order and kind grouping for every public Experience surface
export const projectPublishedExperiences = <Entry>(
  experienceList: ExperienceList,
  project: (experience: Experience, address: PageAddress) => Entry
): ExperiencePublication<Entry> => {
  const initial: PublicationAccumulator<Entry> = {
    slugs: HashSet.empty<string>(),
    all: [],
    employment: [],
    portfolio: [],
  };

  const result = Array.reduce(experienceList, initial, (state, experience) => {
    if (HashSet.has(state.slugs, experience.slug)) return state;

    const address = experiencePageAddress(experience.slug);
    if (!isCrawlableAddress(address)) return state;

    const slugs = HashSet.add(state.slugs, experience.slug);
    const entry = project(experience, address);
    const all = Array.append(state.all, entry);

    return experience.kind === "employment"
      ? { ...state, slugs, all, employment: Array.append(state.employment, entry) }
      : { ...state, slugs, all, portfolio: Array.append(state.portfolio, entry) };
  });

  return { all: result.all, employment: result.employment, portfolio: result.portfolio };
};
