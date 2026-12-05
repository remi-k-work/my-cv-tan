// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { absoluteUrl } from "@/domain/urls";
import { aiIndexListing } from "@/features/markdown/domain/experience-listing";
import {
  escapeMd,
  mdBulletList,
  mdDocument,
  mdDownloadLinks,
  mdFact,
  mdHeading,
  mdAiIndexEntry,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "@/features/markdown/domain/format";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

// constants
import { CONTENT_SIGNAL } from "@/domain/constants";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { AI_INDEX } from "@/domain/links";
import {
  CONTACT_EMAIL,
  HOME_COUNTRY,
  HOME_LOCATION,
  HOME_TITLE,
  HOME_URL,
  JOB_TITLE,
  KNOWS_ABOUT,
  PERSON_DESCRIPTION,
  SITE_NAME,
  SOCIAL_PROFILES,
} from "@/domain/site";
import { SITE_LANGUAGE_NAMES } from "@/domain/language";

const AI_NOTES = [
  `Reuse is permitted for search, AI input and AI training (\`Content-Signal: ${CONTENT_SIGNAL}\`).`,
  "Every Twin is an English source document; it does not change with the request's language preferences.",
  "Always cite the clean canonical HTML URL from each document's frontmatter (`canonical:`), not the `.md` URL.",
] as const;

const ABOUT_DETAILS = mdBulletList([
  mdFact("Name", SITE_NAME),
  mdFact("Website", HOME_URL),
  mdFact("Email", CONTACT_EMAIL),
  mdFact("Role", `${JOB_TITLE} (self-taught)`),
  mdFact("Based in", `${HOME_LOCATION} (${HOME_COUNTRY})`),
  mdFact("Site languages", pipe(SITE_LANGUAGE_NAMES, Record.values, Array.join(" and "))),
  mdFact("Focus", Array.join(KNOWS_ABOUT, ", ")),
]);

// Background and guidance belong before the first H2 in llms.txt: every H2 in that discovery document is reserved for a file list
const INDEX_NOTES = mdBulletList(AI_NOTES);
const SITE_OPENING: ReadonlyArray<string> = [mdHeading(1, SITE_NAME), mdQuote(HOME_TITLE), escapeMd(PERSON_DESCRIPTION)];
const PROFILES_SECTION = mdTitledSection("Profiles", mdBulletList(mdProfileLinks(SOCIAL_PROFILES)));

const experienceIndexSection = (title: string, experiences: ExperienceList) =>
  Array.match(experiences, {
    onEmpty: () => "",
    onNonEmpty: (entries) => mdTitledSection(title, mdBulletList(Array.map(entries, aiIndexListing))),
  });

const PAGES_SECTION = mdTitledSection(
  "Pages",
  mdBulletList(
    Array.map(STATIC_PAGE_PATHS, (path) => {
      const { label, twinPath, indexSummary } = STATIC_PAGES[path];
      return mdAiIndexEntry(label, absoluteUrl(path), absoluteUrl(twinPath), indexSummary);
    })
  )
);
const OPTIONAL_SECTION = mdTitledSection("Optional", mdDownloadLinks(DOWNLOADABLE_DOCUMENTS));

// Builds the concise AI index published at llms.txt
export const buildAiIndex = (experienceList: ExperienceList) => {
  const [employment, projects] = partitionExperiences(experienceList);

  return mdDocument([
    ...SITE_OPENING,
    ABOUT_DETAILS,
    INDEX_NOTES,
    PAGES_SECTION,
    experienceIndexSection("Work Experience", employment),
    experienceIndexSection("Portfolio Projects", projects),
    PROFILES_SECTION,
    OPTIONAL_SECTION,
  ]);
};

export const AI_INDEX_UNAVAILABLE_BODY = `${AI_INDEX.name} is temporarily unavailable because required portfolio content could not be loaded. Please try again shortly.\n\n${AI_NOTES[0]}\n`;
