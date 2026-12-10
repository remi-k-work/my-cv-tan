// services, features, and other libraries
import { Array, Option, Record, pipe } from "effect";
import {
  escapeMd,
  escapeMdInline,
  mdBody,
  mdBulletList,
  mdDocument,
  mdFact,
  mdHeading,
  mdLink,
  mdLinkedEntry,
  mdProfileLinks,
  mdQuote,
  mdTitledSection,
} from "@/domain/markdown";
import { absoluteUrl } from "@/domain/urls";
import { staticPage, staticPageAddress } from "@/domain/pages";
import { inlineText } from "@/domain/helpers";
import { experienceKeywords, experienceLinks, partitionExperiences } from "@/features/experience/domain/helpers";
import { experienceImageAlt } from "@/features/experience/domain/images";
import { experienceListing, experiencePageProjection } from "@/features/experience/domain/page-projection";

// types
import type { PageIdentity } from "@/domain/models";
import type { StaticPagePath, StaticPageProjection } from "@/domain/pages";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

export interface Twin {
  readonly facts: Readonly<Record<string, string>>;
  readonly body: string;
}

// constants
import { AI_INDEX } from "@/domain/links";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH, STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { BRANDED_TITLE, CONTACT_EMAIL, HOME_LOCATION, NOT_FOUND_COPY, SITE_NAME, SOCIAL_PROFILES } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

const YAML_UNSAFE_CHARACTERS = /[\u007f-\u009f\u2028\u2029]/g;
const yamlValue = (value: string) => JSON.stringify(value).replace(YAML_UNSAFE_CHARACTERS, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);

const frontmatter = (fields: Readonly<Record<string, string>>) =>
  pipe(
    Record.toEntries(fields),
    Array.map(([key, value]) => `${key}: ${yamlValue(value)}`),
    (lines) => Array.join(["---", ...lines, "---"], "\n")
  );

export const twinDocument = ({ facts, body }: Twin) => mdDocument([frontmatter(facts), body]);

const twinIdentity = ({ title, description, canonical }: PageIdentity) => ({
  title: BRANDED_TITLE(title),
  description,
  author: SITE_NAME,
  lang: SOURCE_LANGUAGE,
  canonical,
});

const canonicalSourceLink = (canonical: string) => mdLink("Canonical HTML", canonical);
const staticTwinLink = (path: StaticPagePath) => mdLink(STATIC_PAGES[path].label, staticPageAddress(path).twinUrl);
const AI_INDEX_NAVIGATION = mdLink(AI_INDEX.name, AI_INDEX.url);
const navigationSection = (links: string) => mdTitledSection("Related documents", links);

const staticTwinNavigation = (pagePath: StaticPagePath) =>
  navigationSection(
    mdBulletList([
      ...Array.map(
        Array.filter(STATIC_PAGE_PATHS, (path) => path !== pagePath),
        staticTwinLink
      ),
      AI_INDEX_NAVIGATION,
    ])
  );

const EXPERIENCE_TWIN_NAVIGATION = navigationSection(mdBulletList([staticTwinLink(HOME_PATH), AI_INDEX_NAVIGATION]));
const FALLBACK_NAVIGATION = `${escapeMdInline("See")} ${staticTwinLink(HOME_PATH)} ${escapeMdInline("or")} ${AI_INDEX_NAVIGATION}.`;

const MD_EMPTY_MARKER = "_No entries._";
const DOCUMENTS_SECTION = mdTitledSection("Documents", mdBulletList(Array.map(DOWNLOADABLE_DOCUMENTS, ({ label, path }) => mdLink(label, absoluteUrl(path)))));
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
  const [employment, projects] = partitionExperiences(experienceList);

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

export const buildExperienceTwin = (experience: Experience): Twin => {
  const projection = experiencePageProjection(experience, SOURCE_LOCALIZER);
  const { canonical, title, description, screenshot } = projection;
  const { role, company, txt, year } = experience;
  const skills = experienceKeywords(experience);
  const { repository, live, video } = experienceLinks(experience);
  const resources = [
    ["repository", "GitHub Repo", repository],
    ["live", "Live Link", live],
    ["video", "Watch Video", video],
  ] as const;
  const publishedResources = pipe(
    resources,
    Array.map(([key, label, href]) => Option.map(href, (url) => ({ key, label, url }))),
    Array.getSomes
  );
  const links = Array.map(publishedResources, ({ label, url }) => mdLink(label, url));

  return {
    facts: {
      ...twinIdentity(projection),
      type: experience.kind === "employment" ? "work-experience" : "project",
      role: inlineText(role),
      company: inlineText(company),
      year: inlineText(year),
      skills: Array.join(skills, ", "),
      ...Record.fromEntries(Array.map(publishedResources, ({ key, url }) => [key, url] as const)),
      image: screenshot.src,
      image_alt: experienceImageAlt(title, SOURCE_LOCALIZER.translate),
      image_type: screenshot.mime,
      image_width: `${screenshot.width}`,
      image_height: `${screenshot.height}`,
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
      EXPERIENCE_TWIN_NAVIGATION,
    ]),
  };
};

export const NOT_FOUND_TWIN_BODY = twinDocument({
  facts: {
    title: BRANDED_TITLE(NOT_FOUND_COPY.title),
    description: "No page for this address.",
    author: SITE_NAME,
    lang: SOURCE_LANGUAGE,
  },
  body: mdBody([mdHeading(1, NOT_FOUND_COPY.title), "No page for this address.", FALLBACK_NAVIGATION]),
});

export const UNAVAILABLE_TWIN_BODY = mdDocument([
  mdHeading(1, "Content temporarily unavailable"),
  escapeMd("The required portfolio content could not be loaded. Please try again shortly."),
  FALLBACK_NAVIGATION,
]);
