// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { absoluteUrl } from "@/domain/urls";
import {
  mdBulletList,
  mdDocument,
  mdDocumentLinks,
  mdFact,
  mdHeading,
  mdIndexEntry,
  mdLink,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "@/features/markdown/domain/format";
import { escapeMd } from "@/features/markdown/domain/escape";
import { experienceLines, PAGE_ENTRIES } from "@/features/markdown/domain/catalogue";

// types
import type { ExperienceList } from "@/features/experience/domain/models";
import type { IndexEntry } from "@/features/markdown/domain/catalogue";

// constants
import { CONTENT_SIGNAL, DISCOVERY_DOCUMENTS, DOWNLOADABLE_DOCUMENTS, LLMS_TXT_INDEX } from "@/domain/discovery";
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
import { SITE_LANGUAGE_NAMES } from "@/domain/constants";

export const AI_NOTES = [
  `Reuse is permitted for search, AI input and AI training (\`Content-Signal: ${CONTENT_SIGNAL}\`).`,
  "Every Markdown twin is an English source document; it does not change with the request's language preferences.",
  "Every page has a machine-readable Markdown twin; fetch one linked `.md` page at a time.",
  "Always cite the clean canonical HTML URL from each document's frontmatter (`canonical:`), not the `.md` URL.",
  "Structured data (JSON-LD) is embedded in every page head.",
  "Every published page twin states its headline facts as frontmatter (`title`, `description`, `author`, `canonical`, `lang`, `type`), so a document can be indexed without reading the body.",
  "Experience twins also expose `role`, `company`, `year` and optional `skills`, `repository`, `live`, `video` and `image` facts; `image_alt`, `image_type`, `image_width` and `image_height` describe an image when present.",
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

const discoveryLines = (documents: ReadonlyArray<(typeof DISCOVERY_DOCUMENTS)[number]>) =>
  Array.map(documents, ({ name, summary, url }) => `${mdLink(name, url)}: ${summary}.`);

export const DISCOVERY_LINES = discoveryLines(DISCOVERY_DOCUMENTS);
// An index already is its own discovery document; only list the other crawl surfaces
const discoverySection = (selfUrl: string) =>
  mdTitledSection("Discovery", mdBulletList(discoveryLines(Array.filter(DISCOVERY_DOCUMENTS, ({ url }) => url !== selfUrl))));
export const SITE_OPENING: ReadonlyArray<string> = [mdHeading(1, SITE_NAME), mdQuote(HOME_TITLE), escapeMd(PERSON_DESCRIPTION)];
const entryTwinUrl = (entry: IndexEntry) => absoluteUrl(entry.mdHref);

const PAGES_SECTION = mdTitledSection(
  "Pages",
  mdBulletList(Array.map(PAGE_ENTRIES, (entry) => mdIndexEntry(entry.name, entry.canonical, entryTwinUrl(entry), entry.summary)))
);

const OPTIONAL_SECTION = mdTitledSection("Optional", mdDocumentLinks(DOWNLOADABLE_DOCUMENTS));
const PROFILES_SECTION = mdTitledSection("Profiles", mdBulletList(mdProfileLinks(SOCIAL_PROFILES)));

const experienceSection = (title: string, experiences: ExperienceList) =>
  Array.match(experiences, {
    // An empty file list has no discovery value; omit its section rather than publishing a bullet
    // without the link every llms.txt file-list item requires
    onEmpty: () => "",
    onNonEmpty: () => mdTitledSection(title, experienceLines({ experiences, mode: "index" })),
  });

// Builds the concise llms.txt discovery index
export const buildLlmsTxt = (experienceList: ExperienceList) => {
  const [employment, projects] = partitionExperiences(experienceList);

  return mdDocument([
    ...SITE_OPENING,
    ABOUT_DETAILS,
    INDEX_NOTES,
    PAGES_SECTION,
    experienceSection("Work Experience", employment),
    experienceSection("Portfolio Projects", projects),
    PROFILES_SECTION,
    discoverySection(LLMS_TXT_INDEX.url),
    OPTIONAL_SECTION,
  ]);
};

export const unavailableIndexBody = (name: string) =>
  `${name} is temporarily unavailable because required portfolio content could not be loaded. Please try again shortly.\n\n${AI_NOTES[0]}\n`;
