// services, features, and other libraries
import { Array } from "effect";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { experienceListing } from "@/features/experience/domain/page-identity";
import { staticPage } from "@/domain/pages";
import {
  escapeMd,
  escapeMdInline,
  mdBody,
  mdBulletList,
  mdDownloadLinks,
  mdFact,
  mdHeading,
  mdLink,
  mdLinkedEntry,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "@/domain/markdown";
import { canonicalSourceLink, staticTwinNavigation, twinIdentity } from "./document";

// types
import type { StaticPagePath } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { StaticPageProjection } from "@/domain/pages";
import type { Twin } from "./document";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { CONTACT_EMAIL, HOME_LOCATION, SOCIAL_PROFILES } from "@/domain/site";

const MD_EMPTY_MARKER = "_No entries._";
const CONTACT_DETAILS = [...mdProfileLinks(SOCIAL_PROFILES), mdFact("Base", HOME_LOCATION)];

const educationSection = (educationList: EducationList) =>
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
  );

const twinListing = (experience: Experience): string => {
  const { title, twinUrl, summary } = experienceListing(experience, SOURCE_LOCALIZER);
  return mdLinkedEntry(title, twinUrl, summary);
};

const experienceListMarkdown = (experiences: ExperienceList) =>
  Array.match(experiences, {
    onEmpty: () => MD_EMPTY_MARKER,
    onNonEmpty: (entries) => mdBulletList(Array.map(entries, twinListing)),
  });

const DOCUMENTS_SECTION = mdTitledSection("Documents", mdDownloadLinks(DOWNLOADABLE_DOCUMENTS));

const contactChannels = (canonical: string) =>
  mdTitledSection(
    "Channels",
    mdBulletList([`${mdLink("Contact Form", canonical)} (${escapeMdInline("same page in HTML")})`, mdFact("Email", CONTACT_EMAIL), ...CONTACT_DETAILS])
  );

const staticTwinDocument = (pagePath: StaticPagePath, sections: (copy: StaticPageProjection) => ReadonlyArray<string>): Twin => {
  const copy = staticPage(pagePath, SOURCE_LOCALIZER);

  return {
    facts: { ...twinIdentity(copy), type: copy.type },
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

export const buildHomeTwin = (experienceList: ExperienceList): Twin => {
  const [employment, projects] = partitionExperiences(experienceList);

  return staticTwinDocument(HOME_PATH, () => [
    mdTitledSection("Experience", experienceListMarkdown(employment)),
    mdTitledSection("Portfolio Projects", experienceListMarkdown(projects)),
  ]);
};

export const buildEducationTwin = (educationList: EducationList): Twin =>
  staticTwinDocument(EDUCATION_PATH, () => [educationSection(educationList), DOCUMENTS_SECTION]);

export const buildContactTwin = (): Twin => staticTwinDocument(CONTACT_PATH, (copy) => [contactChannels(copy.canonical)]);
