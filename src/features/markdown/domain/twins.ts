// services, features, and other libraries
import { Array, Option, Record, String, pipe } from "effect";
import { isEmployment, partitionExperiences } from "@/features/experience/domain/helpers";
import { sourceStaticPage } from "@/domain/pages";
import { experienceKeywords, experienceLinks, sourceExperienceImageAlt } from "@/features/experience/domain/page-identity";
import { inlineText } from "@/domain/helpers";
import { optionalFacts } from "./helpers";
import { twinLines } from "./index-entries";
import {
  escapeMd,
  escapeMdInline,
  mdBody,
  mdBulletList,
  mdDocument,
  mdDocumentLinks,
  mdFact,
  mdHeading,
  mdLink,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "./format";
import { pageFacts, twinBaseFacts, twinIdentity } from "./models";
import { absoluteUrl } from "@/domain/urls";

// types
import type { PagePath } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList, ExperiencePageIdentity } from "@/features/experience/domain/models";
import type { StaticPageProjection } from "@/domain/pages";
import type { Twin } from "./models";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { CONTACT_EMAIL, HOME_LOCATION, NOT_FOUND_COPY, SOCIAL_PROFILES } from "@/domain/site";
import { MD_EMPTY_MARKER } from "./constants";
import { LLMS_TXT_INDEX } from "@/domain/links";
import { STATIC_PAGES } from "@/domain/pages";

// Error prose belongs to the English source document, so it never depends on the visitor's locale
const NOT_FOUND_MESSAGE = "No page for this address.";
const UNAVAILABLE_MESSAGE = "The required portfolio content could not be loaded. Please try again shortly.";

const canonicalSourceLink = (canonical: string) => mdLink("Canonical HTML", canonical);
const staticTwinLink = (path: PagePath) => mdLink(STATIC_PAGES[path].label, absoluteUrl(STATIC_PAGES[path].mdHref));
const AI_INDEX_MARKDOWN_LINKS: ReadonlyArray<string> = [mdLink(LLMS_TXT_INDEX.name, LLMS_TXT_INDEX.url)];
const [AI_INDEX_LINK] = AI_INDEX_MARKDOWN_LINKS;

// Sibling Twins for a static page, plus the AI index (excludes self)
const twinIndexLinks = (pagePath: PagePath) =>
  mdBulletList([
    ...Array.map(
      Array.filter(Record.keys(STATIC_PAGES), (path) => path !== pagePath),
      staticTwinLink
    ),
    ...AI_INDEX_MARKDOWN_LINKS,
  ]);

const navigationSection = (links: string) => mdTitledSection("Related documents", links);
const pagesSection = (pagePath: PagePath) => navigationSection(twinIndexLinks(pagePath));

const DETAIL_PAGES_SECTION = navigationSection(mdBulletList([staticTwinLink(HOME_PATH), ...AI_INDEX_MARKDOWN_LINKS]));
const DEAD_END_ESCAPE_LINE = `${escapeMdInline("See")} ${staticTwinLink(HOME_PATH)} ${escapeMdInline("or")} ${AI_INDEX_LINK}.`;

const screenshotFacts = (screenshot: ExperiencePageIdentity["screenshot"], title: string) =>
  Option.match(screenshot, {
    onNone: Record.empty<string, string>,
    onSome: ({ src, mime, width, height }) => ({
      image: src,
      image_alt: sourceExperienceImageAlt(title),
      image_type: mime,
      image_width: `${width}`,
      image_height: `${height}`,
    }),
  });

const profileLinks = [...mdProfileLinks(SOCIAL_PROFILES), mdFact("Base", HOME_LOCATION)];

const schoolSections = (educationList: EducationList) =>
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

const DOCUMENTS_SECTION = mdTitledSection("Documents", mdDocumentLinks(DOWNLOADABLE_DOCUMENTS));

const contactChannels = (canonical: string) =>
  mdTitledSection(
    "Channels",
    mdBulletList([`${mdLink("Contact Form", canonical)} (${escapeMdInline("same page in HTML")})`, mdFact("Email", CONTACT_EMAIL), ...profileLinks])
  );

const staticTwinDocument = (pagePath: PagePath, sections: (copy: StaticPageProjection) => ReadonlyArray<string>): Twin => {
  const copy = sourceStaticPage(pagePath);

  return {
    facts: pageFacts(copy),
    body: mdBody([
      mdHeading(1, copy.heading),
      mdQuote(copy.description),
      canonicalSourceLink(copy.canonical),
      escapeMd(copy.lead),
      ...sections(copy),
      pagesSection(copy.path),
    ]),
  };
};

export const buildHomeMd = (experienceList: ExperienceList): Twin => {
  const [employment, projects] = partitionExperiences(experienceList);

  return staticTwinDocument(HOME_PATH, () => [
    mdTitledSection("Experience", twinLines(employment)),
    mdTitledSection("Portfolio Projects", twinLines(projects)),
  ]);
};

export const buildEducationMd = (educationList: EducationList): Twin => {
  return staticTwinDocument(EDUCATION_PATH, () => [schoolSections(educationList), DOCUMENTS_SECTION]);
};

export const buildContactMd = (): Twin => staticTwinDocument(CONTACT_PATH, (copy) => [contactChannels(copy.canonical)]);

export const buildExperienceMd = (identity: ExperiencePageIdentity): Twin => {
  const { experience, canonical, title, description } = identity;
  const { role, company, txt, year } = experience;
  const skills = experienceKeywords(experience);
  const { repository, live, video } = experienceLinks(experience);

  const resources = [
    ["repository", "GitHub Repo", repository],
    ["live", "Live Link", live],
    ["video", "Watch Video", video],
  ] as const;

  const links = pipe(
    resources,
    Array.map(([, label, href]) => Option.map(href, (url) => mdLink(label, url))),
    Array.getSomes
  );

  const skillsText = Array.join(skills, ", ");

  return {
    facts: {
      ...twinIdentity(identity),
      type: isEmployment(experience) ? "work-experience" : "project",
      role: inlineText(role),
      company: inlineText(company),
      year: inlineText(year),
      ...optionalFacts([
        ["skills", pipe(skillsText, Option.liftPredicate(String.isNonEmpty))],
        ...Array.map(resources, ([key, , href]) => [key, href] as const),
      ]),
      ...screenshotFacts(identity.screenshot, title),
    },
    body: mdBody([
      mdHeading(1, title),
      mdQuote(description),
      canonicalSourceLink(canonical),
      mdTitledSection("Overview", escapeMd(txt)),
      mdTitledSection("Details", mdBulletList([mdFact("Role", role), mdFact("Company", company), mdFact("Year", year)])),
      Array.match(skills, {
        onEmpty: () => "",
        onNonEmpty: (entries) => mdTitledSection("Skills Used", mdBulletList(Array.map(entries, escapeMdInline))),
      }),
      Array.match(links, {
        onEmpty: () => "",
        onNonEmpty: (entries) => mdTitledSection("Links", mdBulletList(entries)),
      }),
      DETAIL_PAGES_SECTION,
    ]),
  };
};

const NOT_FOUND_TITLE = NOT_FOUND_COPY.title;

export const NOT_FOUND_TWIN = {
  facts: twinBaseFacts(NOT_FOUND_TITLE, NOT_FOUND_MESSAGE),
  body: mdBody([mdHeading(1, NOT_FOUND_TITLE), NOT_FOUND_MESSAGE, DEAD_END_ESCAPE_LINE]),
};

export const UNAVAILABLE_MARKDOWN_BODY = mdDocument([mdHeading(1, "Content temporarily unavailable"), escapeMd(UNAVAILABLE_MESSAGE), DEAD_END_ESCAPE_LINE]);
