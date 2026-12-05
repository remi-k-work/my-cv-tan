// services, features, and other libraries
import { Array, Option, Record, String, pipe } from "effect";
import { partitionExperiences } from "@/features/experience/domain/helpers";
import { staticPage } from "@/domain/pages";
import { experienceImageAlt, experienceKeywords, experienceLinks } from "@/features/experience/domain/page-identity";
import { inlineText } from "@/domain/helpers";
import { twinListing } from "./experience-listing";
import {
  escapeMd,
  escapeMdInline,
  mdBody,
  mdBulletList,
  mdDocument,
  mdDownloadLinks,
  mdFact,
  mdHeading,
  mdLink,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "./format";
import { absoluteUrl } from "@/domain/urls";

// types
import type { PageIdentity, StaticPagePath } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList, ExperiencePageIdentity } from "@/features/experience/domain/models";
import type { StaticPageProjection } from "@/domain/pages";

export interface Twin {
  readonly facts: Readonly<Record<string, string>>;
  readonly body: string;
}

// constants
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { AI_INDEX } from "@/domain/links";
import { BRANDED_TITLE, CONTACT_EMAIL, HOME_LOCATION, NOT_FOUND_COPY, SITE_NAME, SOCIAL_PROFILES } from "@/domain/site";

const YAML_UNSAFE_CHARACTERS = /[\u007f-\u009f\u2028\u2029]/g;

// JSON quoting leaves these characters literal, so escape them for YAML double-quoted scalars
const yamlValue = (value: string) =>
  JSON.stringify(value).replace(YAML_UNSAFE_CHARACTERS, (char) => `\\u${pipe(char.charCodeAt(0).toString(16), String.padStart(4, "0"))}`);

const frontmatter = (fields: Readonly<Record<string, string>>) =>
  pipe(
    Record.toEntries(fields),
    Array.map(([key, value]) => `${key}: ${yamlValue(value)}`),
    (lines) => Array.join(["---", ...lines, "---"], "\n")
  );

export const twinDocument = ({ facts, body }: Twin) => mdDocument([frontmatter(facts), body]);

const MD_EMPTY_MARKER = "_No entries._";

// Error prose belongs to the English source document, so it never depends on the visitor's locale
const NOT_FOUND_MESSAGE = "No page for this address.";
const UNAVAILABLE_MESSAGE = "The required portfolio content could not be loaded. Please try again shortly.";

// Every Twin is an English source document: its `lang` fact names the source language
const twinBaseFacts = (title: string, description: string) =>
  ({
    title: BRANDED_TITLE(title),
    description,
    author: SITE_NAME,
    lang: SOURCE_LANGUAGE,
  }) as const;

const twinIdentity = ({ title, description, canonical }: PageIdentity) => ({
  ...twinBaseFacts(title, description),
  canonical,
});

const pageFacts = (copy: StaticPageProjection) => ({
  ...twinIdentity(copy),
  type: copy.type,
});

const canonicalSourceLink = (canonical: string) => mdLink("Canonical HTML", canonical);
const staticTwinLink = (path: StaticPagePath) => mdLink(STATIC_PAGES[path].label, absoluteUrl(STATIC_PAGES[path].twinPath));
const AI_INDEX_LINK = mdLink(AI_INDEX.name, AI_INDEX.url);

// Sibling Twins for a static page, plus the AI index (excludes self)
const twinIndexLinks = (pagePath: StaticPagePath) =>
  mdBulletList([
    ...Array.map(
      Array.filter(STATIC_PAGE_PATHS, (path) => path !== pagePath),
      staticTwinLink
    ),
    AI_INDEX_LINK,
  ]);

const navigationSection = (links: string) => mdTitledSection("Related documents", links);
const DETAIL_PAGES_SECTION = navigationSection(mdBulletList([staticTwinLink(HOME_PATH), AI_INDEX_LINK]));
const FALLBACK_NAVIGATION = `${escapeMdInline("See")} ${staticTwinLink(HOME_PATH)} ${escapeMdInline("or")} ${AI_INDEX_LINK}.`;

const screenshotFacts = ({ src, mime, width, height }: ExperiencePageIdentity["screenshot"], title: string) => ({
  image: src,
  image_alt: experienceImageAlt(title, SOURCE_LOCALIZER),
  image_type: mime,
  image_width: `${width}`,
  image_height: `${height}`,
});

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
    facts: pageFacts(copy),
    body: mdBody([
      mdHeading(1, copy.heading),
      mdQuote(copy.description),
      canonicalSourceLink(copy.canonical),
      escapeMd(copy.lead),
      ...sections(copy),
      navigationSection(twinIndexLinks(copy.path)),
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

export const buildExperienceTwin = (identity: ExperiencePageIdentity): Twin => {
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

  return {
    facts: {
      ...twinIdentity(identity),
      type: experience.kind === "employment" ? "work-experience" : "project",
      role: inlineText(role),
      company: inlineText(company),
      year: inlineText(year),
      skills: Array.join(skills, ", "),
      ...pipe(
        resources,
        Array.map(([key, , href]) => Option.map(href, (fact) => [key, fact] as const)),
        Array.getSomes,
        Record.fromEntries
      ),
      ...screenshotFacts(identity.screenshot, title),
    },
    body: mdBody([
      mdHeading(1, title),
      mdQuote(description),
      canonicalSourceLink(canonical),
      mdTitledSection("Overview", escapeMd(txt)),
      mdTitledSection("Details", mdBulletList([mdFact("Role", role), mdFact("Company", company), mdFact("Year", year)])),
      mdTitledSection("Skills Used", mdBulletList(Array.map(skills, escapeMdInline))),
      Array.match(links, {
        onEmpty: () => "",
        onNonEmpty: (entries) => mdTitledSection("Links", mdBulletList(entries)),
      }),
      DETAIL_PAGES_SECTION,
    ]),
  };
};

export const NOT_FOUND_TWIN: Twin = {
  facts: twinBaseFacts(NOT_FOUND_COPY.title, NOT_FOUND_MESSAGE),
  body: mdBody([mdHeading(1, NOT_FOUND_COPY.title), NOT_FOUND_MESSAGE, FALLBACK_NAVIGATION]),
};
export const UNAVAILABLE_TWIN_BODY = mdDocument([mdHeading(1, "Content temporarily unavailable"), escapeMd(UNAVAILABLE_MESSAGE), FALLBACK_NAVIGATION]);
