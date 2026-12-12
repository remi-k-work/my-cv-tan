// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { escapeMd, mdBulletList, mdDocument, mdFact, mdHeading, mdLink, mdLinkedEntry, mdProfileLinks, mdQuote, mdTitledSection } from "@/domain/markdown";
import { discoveryCatalog } from "./catalog";

// types
import type { ExperienceList } from "@/features/experience/domain/models";
import type { DiscoveryExperience } from "./catalog";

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
import { CONTENT_SIGNAL } from "./crawl-policy";

const { translate } = SOURCE_LOCALIZER;

// Retrieval links lead to Markdown; the canonical HTML URL remains the citation source
const aiIndexEntry = ({ label, canonical, twinUrl, summary }: Pick<DiscoveryExperience, "label" | "canonical" | "twinUrl" | "summary">) =>
  `${mdLinkedEntry(label, twinUrl, summary)} ${mdLink("HTML", canonical)}`;

const AI_NOTES = [
  `Reuse is permitted for search, AI input and AI training (\`Content-Signal: ${CONTENT_SIGNAL}\`).`,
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

const experienceIndexSection = (title: string, experiences: ReadonlyArray<DiscoveryExperience>) =>
  Array.match(experiences, {
    onEmpty: () => "",
    onNonEmpty: (entries) => mdTitledSection(title, mdBulletList(Array.map(entries, aiIndexEntry))),
  });

export const buildAiIndex = (experienceList: ExperienceList) => {
  const { pages, documents, experiences } = discoveryCatalog(experienceList);

  // Background and guidance precede the H2 file lists required by llms.txt
  return mdDocument([
    ...SITE_OPENING,
    ABOUT_DETAILS,
    mdBulletList(AI_NOTES),
    mdTitledSection("Pages", mdBulletList(Array.map(pages, aiIndexEntry))),
    experienceIndexSection(
      "Work Experience",
      Array.filter(experiences, ({ kind }) => kind === "employment")
    ),
    experienceIndexSection(
      "Portfolio Projects",
      Array.filter(experiences, ({ kind }) => kind === "portfolio")
    ),
    PROFILES_SECTION,
    mdTitledSection("Optional", mdBulletList(Array.map(documents, ({ label, canonical }) => mdLink(label, canonical)))),
  ]);
};

export const AI_INDEX_UNAVAILABLE_BODY = `${AI_INDEX.name} is temporarily unavailable because required portfolio content could not be loaded. Please try again shortly.\n\n${AI_NOTES[0]}\n`;
