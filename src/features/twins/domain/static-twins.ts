// services, features, and other libraries
import { Array } from "effect";
import {
  escapeMd,
  escapeMdInline,
  mdBody,
  mdBulletList,
  mdFact,
  mdHeading,
  mdLink,
  mdLinkedEntry,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "@/domain/markdown";
import { staticPage } from "@/domain/pages";
import { canonicalSourceLink, staticTwinNavigation, twinFrontmatter } from "./twin-document";

// types
import type { StaticPagePath, StaticPageProjection } from "@/domain/pages";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceListing } from "@/features/experience/domain/page-projection";
import type { DiscoveryProjection } from "@/features/discovery/domain/catalog";
import type { Twin } from "./twin-document";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/page-paths";
import { CONTACT_EMAIL, HOME_LOCATION, SOCIAL_PROFILES } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { DISCOVERY_INVENTORY } from "@/features/discovery/domain/inventory";

const MD_EMPTY_MARKER = "_No entries._";
const DOCUMENTS_SECTION = mdTitledSection(
  "Documents",
  mdBulletList(Array.map(DISCOVERY_INVENTORY.documents, ({ label, canonical }) => mdLink(label, canonical)))
);
const CONTACT_DETAILS = [...mdProfileLinks(SOCIAL_PROFILES), mdFact("Base", HOME_LOCATION)];

const staticTwinDocument = (pagePath: StaticPagePath, sections: (copy: StaticPageProjection) => ReadonlyArray<string>): Twin => {
  const copy = staticPage(pagePath, SOURCE_LOCALIZER);

  return {
    facts: { ...twinFrontmatter(copy), type: copy.type },
    body: mdBody([
      mdHeading(1, copy.title),
      mdQuote(copy.description),
      canonicalSourceLink(copy.canonical),
      escapeMd(copy.lead),
      ...sections(copy),
      staticTwinNavigation(copy.path),
    ]),
  };
};

const twinListing = ({ title, twinUrl, summary }: ExperienceListing): string => mdLinkedEntry(title, twinUrl, summary);

const experienceListMarkdown = (experiences: ReadonlyArray<ExperienceListing>) =>
  Array.match(experiences, {
    onEmpty: () => MD_EMPTY_MARKER,
    onNonEmpty: (entries) => mdBulletList(Array.map(entries, twinListing)),
  });

export const buildHomeTwin = ({ experienceListings }: DiscoveryProjection): Twin => {
  const { employment, projects } = experienceListings();

  return staticTwinDocument(HOME_PATH, () => [
    mdTitledSection("Experience", experienceListMarkdown(employment)),
    mdTitledSection("Portfolio Projects", experienceListMarkdown(projects)),
  ]);
};

export const buildEducationTwin = (educationList: EducationList): Twin =>
  staticTwinDocument(EDUCATION_PATH, () => [
    mdTitledSection(
      "Education",
      Array.match(educationList, {
        onEmpty: () => MD_EMPTY_MARKER,
        onNonEmpty: (entries) =>
          mdBody(
            Array.map(entries, ({ name, year, location, info }) =>
              mdBody([mdHeading(3, name), mdBulletList([mdFact("Years", year), mdFact("Location", location)]), escapeMd(info)])
            )
          ),
      })
    ),
    DOCUMENTS_SECTION,
  ]);

export const buildContactTwin = (): Twin =>
  staticTwinDocument(CONTACT_PATH, (copy) => [
    mdTitledSection(
      "Channels",
      mdBulletList([`${mdLink("Contact Form", copy.canonical)} (${escapeMdInline("same page in HTML")})`, mdFact("Email", CONTACT_EMAIL), ...CONTACT_DETAILS])
    ),
  ]);
