// services, features, and other libraries
import { Array, Record } from "effect";
import { experienceDescription, sourceExperienceIdentity } from "@/features/experience/domain/page-identity";
import { inlineText } from "@/domain/helpers";
import { absoluteUrl } from "@/domain/urls";
import { escapeMdInline, mdBulletList, mdIndexEntry, mdLink } from "./format";

// types
import type { PagePath } from "@/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// The metadata every indexed document carries; every Twin URL names the single English document
export interface AIIndexEntry {
  readonly name: string;
  readonly canonical: string;
  readonly mdHref: string;
  readonly summary?: string;
}

// constants
import { STATIC_PAGES } from "@/domain/pages";
import { MD_EMPTY_MARKER } from "./constants";

export const pageIndexEntry = (pagePath: PagePath): AIIndexEntry => {
  const { label, mdHref, indexSummary } = STATIC_PAGES[pagePath];

  return { name: label, canonical: absoluteUrl(pagePath), mdHref, summary: indexSummary };
};

export const AI_INDEX_PAGE_ENTRIES: ReadonlyArray<AIIndexEntry> = Array.map(Record.keys(STATIC_PAGES), pageIndexEntry);

// The list adds the authored year to the same 160-character description every other surface uses
const experienceSummary = (experience: Experience) => `${experienceDescription(experience)} (${inlineText(experience.year)})`;

const experienceList = (experiences: ExperienceList, line: (experience: Experience) => string) =>
  Array.match(experiences, {
    onEmpty: () => MD_EMPTY_MARKER,
    onNonEmpty: (entries) => mdBulletList(Array.map(entries, line)),
  });

// The home Twin links each experience to its Twin with its summary
export const twinLines = (experiences: ExperienceList) =>
  experienceList(experiences, (experience) => {
    const identity = sourceExperienceIdentity(experience);

    return `${mdLink(identity.title, absoluteUrl(identity.markdownPath))}: ${escapeMdInline(experienceSummary(experience))}`;
  });

// The AI index additionally cites the canonical HTML URL each Twin represents
export const indexLines = (experiences: ExperienceList) =>
  experienceList(experiences, (experience) => {
    const identity = sourceExperienceIdentity(experience);

    return mdIndexEntry(identity.title, identity.canonical, absoluteUrl(identity.markdownPath), experienceSummary(experience));
  });
