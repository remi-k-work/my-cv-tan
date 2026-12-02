// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { experienceDescription, experienceIdentity } from "@/features/experience/domain/page-identity";
import { inlineText } from "@/domain/helpers";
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
} from "@/features/markdown/domain/format";

// types
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { CONTENT_SIGNAL } from "@/domain/constants";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES } from "@/domain/pages";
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

const PAGES_SECTION = mdTitledSection(
  "Pages",
  mdBulletList(
    Array.map(Record.keys(STATIC_PAGES), (path) => {
      const { label, twinPath, indexSummary } = STATIC_PAGES[path];
      return mdIndexEntry(label, absoluteUrl(path), absoluteUrl(twinPath), indexSummary);
    })
  )
);

const OPTIONAL_SECTION = mdTitledSection("Optional", mdDocumentLinks(DOWNLOADABLE_DOCUMENTS));
const PROFILES_SECTION = mdTitledSection("Profiles", mdBulletList(mdProfileLinks(SOCIAL_PROFILES)));

const experienceSummary = (experience: Experience) => `${experienceDescription(experience)} (${inlineText(experience.year)})`;

const indexLines = (experiences: ExperienceList) =>
  mdBulletList(
    Array.map(experiences, (experience) => {
      const identity = experienceIdentity(experience, SOURCE_LOCALIZER);
      return mdIndexEntry(identity.title, identity.canonical, absoluteUrl(identity.twinPath), experienceSummary(experience));
    })
  );

const experienceIndexSection = (title: string, experiences: ExperienceList) =>
  Array.match(experiences, {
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
