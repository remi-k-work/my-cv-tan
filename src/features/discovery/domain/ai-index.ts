// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { escapeMd, mdBulletList, mdDocument, mdFact, mdHeading, mdLink, mdLinkedEntry, mdProfileLinks, mdQuote, mdTitledSection } from "@/domain/markdown";

// types
import type { DiscoveryProjection } from "./catalog";
import type { DiscoveryPage } from "./inventory";

type AiIndexEntry = Pick<DiscoveryPage, "title" | "canonical" | "twinUrl" | "summary">;

// constants
import { SITE_LANGUAGE_NAMES } from "@/domain/language";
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
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { CONTENT_SIGNAL } from "@/domain/crawl-policy";

const { translate } = SOURCE_LOCALIZER;

// Retrieval links lead to Markdown; the canonical HTML URL remains the citation source
const aiIndexEntry = ({ title, canonical, twinUrl, summary }: AiIndexEntry) => `${mdLinkedEntry(title, twinUrl, summary)} ${mdLink("HTML", canonical)}`;

const AI_REUSE_NOTE = `Reuse is permitted for search, AI input and AI training (\`Content-Signal: ${CONTENT_SIGNAL}\`).`;
const AI_NOTES = [
  AI_REUSE_NOTE,
  "Every Twin is an English source document; it does not change with the request's language preferences.",
  "Always cite the clean canonical HTML URL from each Twin's frontmatter (`canonical:`), not the `.md` URL.",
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

const SITE_OPENING: ReadonlyArray<string> = [mdHeading(1, translate(SITE_NAME)), mdQuote(translate(HOME_TITLE)), escapeMd(translate(PERSON_DESCRIPTION))];
const PROFILES_SECTION = mdTitledSection(
  "Profiles",
  mdBulletList(mdProfileLinks(Array.map(SOCIAL_PROFILES, ({ name, href }) => ({ name: translate(name), href }))))
);

const indexSection = (title: string, entries: ReadonlyArray<string>) =>
  Array.match(entries, {
    onEmpty: () => "",
    onNonEmpty: (values) => mdTitledSection(title, mdBulletList(values)),
  });

export const buildAiIndex = ({ pages, documents, experienceListings }: DiscoveryProjection) => {
  const { employment, projects } = experienceListings();

  // Background and guidance precede the H2 file lists required by llms.txt
  return mdDocument([
    ...SITE_OPENING,
    ABOUT_DETAILS,
    mdBulletList(AI_NOTES),
    indexSection("Pages", Array.map(pages, aiIndexEntry)),
    indexSection("Work Experience", Array.map(employment, aiIndexEntry)),
    indexSection("Portfolio Projects", Array.map(projects, aiIndexEntry)),
    PROFILES_SECTION,
    indexSection(
      "Optional",
      Array.map(documents, ({ label, canonical }) => mdLink(label, canonical))
    ),
  ]);
};

export const AI_INDEX_UNAVAILABLE_BODY = `${AI_INDEX.name} is temporarily unavailable because required portfolio content could not be loaded. Please try again shortly.\n\n${AI_REUSE_NOTE}\n`;
