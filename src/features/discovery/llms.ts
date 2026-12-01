// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { absoluteUrl } from "@/domain/urls";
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
} from "@/features/markdown/format";
import { indexLines } from "@/features/markdown/index-entries";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/public-documents";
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
import { AI_INDEX_PAGE_ENTRIES } from "@/features/markdown/index-entries";
import { AI_NOTES } from "./constants";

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

const PAGES_SECTION = mdTitledSection(
  "Pages",
  mdBulletList(Array.map(AI_INDEX_PAGE_ENTRIES, (entry) => mdIndexEntry(entry.name, entry.canonical, absoluteUrl(entry.mdHref), entry.summary)))
);

const OPTIONAL_SECTION = mdTitledSection("Optional", mdDocumentLinks(DOWNLOADABLE_DOCUMENTS));
const PROFILES_SECTION = mdTitledSection("Profiles", mdBulletList(mdProfileLinks(SOCIAL_PROFILES)));

const experienceIndexSection = (title: string, experiences: ExperienceList) =>
  Array.match(experiences, {
    // An empty file list has no discovery value; omit its section rather than publishing a bullet
    // without the link every llms.txt file-list item requires
    onEmpty: () => "",
    onNonEmpty: () => mdTitledSection(title, indexLines(experiences)),
  });

// Builds the concise llms.txt discovery index
export const buildLlmsTxt = (experienceList: ExperienceList) => {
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

export const unavailableIndexBody = (name: string) =>
  `${name} is temporarily unavailable because required portfolio content could not be loaded. Please try again shortly.\n\n${AI_NOTES[0]}\n`;
