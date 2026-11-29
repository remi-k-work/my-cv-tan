// services, features, and other libraries
import { Array, Match } from "effect";
import { excerpt } from "@/features/experience/domain/helpers";
import { experienceIdentity, inlineText } from "@/features/experience/domain/seo";
import { absoluteUrl } from "@/domain/urls";
import { escapeMdInline } from "./escape";
import { mdBulletList, mdIndexEntry, mdLink } from "./format";

// types
import type { PagePath } from "@/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { ExperienceIdentity } from "@/features/experience/domain/models";

// The metadata every indexed document carries; every twin URL names the single English document
export interface IndexEntry {
  readonly name: string;
  readonly canonical: string;
  readonly mdHref: string;
  readonly summary?: string;
}

interface ExperienceLinesInput {
  readonly experiences: ExperienceList;
  readonly mode: "twin" | "index";
}

// constants
import { DEFAULT_LANGUAGE } from "@/domain/constants";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { MD_EMPTY_MARKER } from "./format";

const LIST_EXCERPT_LENGTH = 140;

export const pageEntry = (pagePath: PagePath): IndexEntry => {
  const { label, mdHref, indexSummary } = STATIC_PAGES[pagePath];

  return { name: label, canonical: absoluteUrl(pagePath), mdHref, summary: indexSummary };
};

export const PAGE_ENTRIES: ReadonlyArray<IndexEntry> = Array.map(STATIC_PAGE_PATHS, pageEntry);

export const experienceEntry = (identity: ExperienceIdentity): IndexEntry => ({
  name: identity.title,
  canonical: identity.canonical,
  mdHref: identity.markdownPath,
});

const experienceLine = (experience: Experience, mode: ExperienceLinesInput["mode"]) => {
  const identity = experienceIdentity({ experience, preferredLanguage: DEFAULT_LANGUAGE });
  const summary = `${excerpt(inlineText(experience.txt), LIST_EXCERPT_LENGTH)} (${inlineText(experience.year)})`;
  const twin = absoluteUrl(identity.markdownPath);

  return Match.value(mode).pipe(
    Match.when("twin", () => `${mdLink(identity.title, twin)}: ${escapeMdInline(summary)}`),
    Match.when("index", () => mdIndexEntry(identity.title, identity.canonical, twin, summary)),
    Match.exhaustive
  );
};

// One projection shared by the index and home twin; only the index adds the canonical citation link
export const experienceLines = ({ experiences, mode }: ExperienceLinesInput) =>
  Array.match(experiences, {
    onEmpty: () => MD_EMPTY_MARKER,
    onNonEmpty: (entries) => mdBulletList(Array.map(entries, (experience) => experienceLine(experience, mode))),
  });
