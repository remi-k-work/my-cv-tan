// The AI index entries every discovery surface reads: the metadata one indexed document carries,
// and the two experience list projections the home twin and llms.txt publish

// services, features, and other libraries
import { Array } from "effect";
import { experienceDescription, experienceSourceIdentity, } from "@/features/experience/domain/seo"; import { inlineText } from "@/domain/helpers";
import { absoluteUrl } from "@/domain/urls";

import { escapeMdInline, mdBulletList, mdIndexEntry, mdLink, MD_EMPTY_MARKER } from "./format";

// types
import type { PagePath } from "@/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// The metadata every indexed document carries; every twin URL names the single English document
export interface AIIndexEntry {
  readonly name: string;
  readonly canonical: string;
  readonly mdHref: string;
  readonly summary?: string;
}

// constants
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";

export const pageIndexEntry = (pagePath: PagePath): AIIndexEntry => {
  const { label, mdHref, indexSummary } = STATIC_PAGES[pagePath];

  return { name: label, canonical: absoluteUrl(pagePath), mdHref, summary: indexSummary };
};

export const AI_INDEX_PAGE_ENTRIES: ReadonlyArray<AIIndexEntry> = Array.map(STATIC_PAGE_PATHS, pageIndexEntry);

// The list adds the authored year to the same 160-character description every other surface uses
const experienceSummary = (experience: Experience) => `${experienceDescription(experience)} (${inlineText(experience.year)})`;

// An empty file list has no discovery value; it publishes the marker instead of a bullet with no link
const experienceList = (experiences: ExperienceList, line: (experience: Experience) => string) =>
  Array.match(experiences, {
    onEmpty: () => MD_EMPTY_MARKER,
    onNonEmpty: (entries) => mdBulletList(Array.map(entries, line)),
  });

// The home twin links each experience to its Markdown twin with its summary
export const twinLines = (experiences: ExperienceList) =>
  experienceList(experiences, (experience) => {
    const identity = experienceSourceIdentity(experience);

    return `${mdLink(identity.title, absoluteUrl(identity.markdownPath))}: ${escapeMdInline(experienceSummary(experience))}`;
  });

// The AI index additionally cites the canonical HTML URL each twin represents
export const indexLines = (experiences: ExperienceList) =>
  experienceList(experiences, (experience) => {
    const identity = experienceSourceIdentity(experience);

    return mdIndexEntry(identity.title, identity.canonical, absoluteUrl(identity.markdownPath), experienceSummary(experience));
  });