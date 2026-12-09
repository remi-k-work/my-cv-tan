// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { experienceListing } from "@/features/experience/domain/page-identity";
import { escapeMd, mdBulletList, mdDocument, mdFact, mdHeading, mdLink, mdLinkedEntry, mdProfileLinks, mdQuote, mdTitledSection } from "@/domain/markdown";

// types
import type { DiscoveryEntry } from "./discovery-entries";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// constants
import { CONTENT_SIGNAL } from "./crawl-policy";
import { DISCOVERY_ENTRIES } from "./discovery-entries";
import { AI_INDEX } from "@/domain/links";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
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

const { translate } = SOURCE_LOCALIZER;

// llms.txt retrieval links lead to Markdown; the canonical HTML URL remains the citation source
const aiIndexEntry = (label: string, canonical: string, markdownUrl: string, summary: string) =>
  `${mdLinkedEntry(label, markdownUrl, summary)} ${mdLink("HTML", canonical)}`;

const aiIndexListing = (experience: Experience): string => {
  const { title, canonical, twinUrl, summary } = experienceListing(experience, SOURCE_LOCALIZER);
  return aiIndexEntry(title, canonical, twinUrl, summary);
};

const AI_NOTES = [
  `Reuse is permitted for search, AI input and AI training (\`Content-Signal: ${CONTENT_SIGNAL}\`).`,
  "Every Twin is an English source document; it does not change with the request's language preferences.",
  "Always cite the clean canonical HTML URL from each document's frontmatter (`canonical:`), not the `.md` URL.",
] as const;

const ABOUT_DETAILS = mdBulletList([
  mdFact("Name", translate(SITE_NAME)),
  mdFact("Website", HOME_URL),
  mdFact("Email", CONTACT_EMAIL),
  mdFact("Role", translate(JOB_TITLE)),
  mdFact("Based in", `${translate(HOME_LOCATION)} (${HOME_COUNTRY})`),
  mdFact("Site languages", pipe(SITE_LANGUAGE_NAMES, Record.values, Array.join(" and "))),
  mdFact(
    "Focus",
    Array.join(
      Array.map(KNOWS_ABOUT, (topic) => translate(topic)),
      ", "
    )
  ),
]);

// Background and guidance belong before the first H2 in llms.txt: every H2 in that discovery document is reserved for a file list
const INDEX_NOTES = mdBulletList(AI_NOTES);
const SITE_OPENING: ReadonlyArray<string> = [mdHeading(1, translate(SITE_NAME)), mdQuote(translate(HOME_TITLE)), escapeMd(translate(PERSON_DESCRIPTION))];
const PROFILES_SECTION = mdTitledSection(
  "Profiles",
  mdBulletList(mdProfileLinks(Array.map(SOCIAL_PROFILES, ({ name, href }) => ({ name: translate(name), href }))))
);

const experienceIndexSection = (title: string, experiences: ExperienceList) =>
  Array.match(experiences, {
    onEmpty: () => "",
    onNonEmpty: (entries) => mdTitledSection(title, mdBulletList(Array.map(entries, aiIndexListing))),
  });

const pageEntries = Array.filter(DISCOVERY_ENTRIES, (entry): entry is Extract<DiscoveryEntry, { readonly kind: "page" }> => entry.kind === "page");
const documentEntries = Array.filter(DISCOVERY_ENTRIES, (entry): entry is Extract<DiscoveryEntry, { readonly kind: "document" }> => entry.kind === "document");

const PAGES_SECTION = mdTitledSection(
  "Pages",
  mdBulletList(Array.map(pageEntries, ({ label, canonical, twinUrl, summary }) => aiIndexEntry(label, canonical, twinUrl, summary)))
);
const OPTIONAL_SECTION = mdTitledSection("Optional", mdBulletList(Array.map(documentEntries, ({ label, canonical }) => mdLink(label, canonical))));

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
