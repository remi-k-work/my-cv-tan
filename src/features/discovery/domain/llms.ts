// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { discoveryEntries, isDownloadEntry, isPageEntry } from "./helpers";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { absoluteUrl } from "@/domain/urls";
import { experienceListing } from "@/features/markdown/domain/experience-listing";
import {
  escapeMd,
  mdBulletList,
  mdDocument,
  mdDocumentLinks,
  mdFact,
  mdHeading,
  mdIndexEntry,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "@/features/markdown/domain/format";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { CONTENT_SIGNAL } from "@/domain/constants";
import {
  CONTACT_EMAIL,
  HOME_COUNTRY,
  HOME_LOCATION,
  HOME_TITLE,
  JOB_TITLE,
  KNOWS_ABOUT,
  PERSON_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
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
  mdFact("Website", SITE_URL),
  mdFact("Email", CONTACT_EMAIL),
  mdFact("Role", `${JOB_TITLE} (self-taught)`),
  mdFact("Based in", `${HOME_LOCATION} (${HOME_COUNTRY})`),
  mdFact("Site languages", pipe(SITE_LANGUAGE_NAMES, Record.values, Array.join(" and "))),
  mdFact("Focus", Array.join(KNOWS_ABOUT, ", ")),
]);

// Background and guidance belong before the first H2 in llms.txt: every H2 in that discovery
// document is reserved for a file list
const INDEX_NOTES = mdBulletList(AI_NOTES);

const SITE_OPENING: ReadonlyArray<string> = [mdHeading(1, SITE_NAME), mdQuote(HOME_TITLE), escapeMd(PERSON_DESCRIPTION)];

const PROFILES_SECTION = mdTitledSection("Profiles", mdBulletList(mdProfileLinks(SOCIAL_PROFILES)));

const indexLines = (experiences: ExperienceList) => mdBulletList(Array.map(experiences, (experience) => experienceListing(experience, { cite: true })));

const experienceIndexSection = (title: string, experiences: ExperienceList) =>
  Array.match(experiences, {
    onEmpty: () => "",
    onNonEmpty: () => mdTitledSection(title, indexLines(experiences)),
  });

// Builds the concise llms.txt discovery index
export const buildLlmsTxt = (experienceList: ExperienceList) => {
  const [employment, projects] = partitionExperiences(experienceList);
  const entries = discoveryEntries(SOURCE_LOCALIZER);
  const pagesSection = mdTitledSection(
    "Pages",
    mdBulletList(
      Array.map(Array.filter(entries, isPageEntry), ({ label, canonical, twinPath, indexSummary }) =>
        mdIndexEntry(label, canonical, absoluteUrl(twinPath), indexSummary)
      )
    )
  );
  const optionalSection = mdTitledSection("Optional", mdDocumentLinks(Array.filter(entries, isDownloadEntry)));

  return mdDocument([
    ...SITE_OPENING,
    ABOUT_DETAILS,
    INDEX_NOTES,
    pagesSection,
    experienceIndexSection("Work Experience", employment),
    experienceIndexSection("Portfolio Projects", projects),
    PROFILES_SECTION,
    optionalSection,
  ]);
};

export const unavailableIndexBody = (name: string) =>
  `${name} is temporarily unavailable because required portfolio content could not be loaded. Please try again shortly.\n\n${AI_NOTES[0]}\n`;
