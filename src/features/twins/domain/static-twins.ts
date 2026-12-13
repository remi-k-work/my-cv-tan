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
import { absoluteUrl } from "@/domain/urls";
import { staticPage } from "@/domain/pages";
import { experiencePageAddress } from "@/domain/experience-address";
import { isCrawlableAddress, isCrawlablePath } from "@/domain/crawl-policy";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { experienceListing } from "@/features/experience/domain/page-projection";
import { canonicalSourceLink, staticTwinNavigation, twinIdentity } from "./twin-document";

// types
import type { StaticPagePath, StaticPageProjection } from "@/domain/pages";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { Twin } from "./twin-document";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { CONTACT_EMAIL, HOME_LOCATION, SOCIAL_PROFILES } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

const MD_EMPTY_MARKER = "_No entries._";
const DOCUMENTS_SECTION = mdTitledSection(
  "Documents",
  mdBulletList(
    Array.map(
      Array.filter(DOWNLOADABLE_DOCUMENTS, ({ path }) => isCrawlablePath(path)),
      ({ label, path }) => mdLink(label, absoluteUrl(path))
    )
  )
);
const CONTACT_DETAILS = [...mdProfileLinks(SOCIAL_PROFILES), mdFact("Base", HOME_LOCATION)];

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

const twinListing = (experience: Experience): string => {
  const { title, twinUrl, summary } = experienceListing(experience, SOURCE_LOCALIZER);
  return mdLinkedEntry(title, twinUrl, summary);
};

const experienceListMarkdown = (experiences: ExperienceList) =>
  Array.match(experiences, {
    onEmpty: () => MD_EMPTY_MARKER,
    onNonEmpty: (entries) => mdBulletList(Array.map(entries, twinListing)),
  });

export const buildHomeTwin = (experienceList: ExperienceList): Twin => {
  const crawlable = Array.filter(experienceList, ({ slug }) => isCrawlableAddress(experiencePageAddress(slug)));
  const [employment, projects] = partitionExperiences(crawlable);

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
