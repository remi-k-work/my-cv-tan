// The Markdown twin builders: one document per page, in the English source every published twin
// carries. The constructors come from ./format, the index entries from ./index-entries, and the
// navigation sections both live beside the builders that emit them.

// services, features, and other libraries
import { Array, Option, Record, String, pipe } from "effect";
import { isEmployment, partitionExperiences } from "@/features/experience/domain/helpers";
import { sourceStaticPage } from "@/domain/pages";
import { experienceImageAltSource, experienceKeywords, experienceLinks, } from "@/features/experience/domain/seo"; import { inlineText } from "@/domain/helpers";
import { twinLines } from "./index-entries";
import { escapeMd, escapeMdInline, mdBody, mdBulletList, mdDocumentLinks, mdFact, mdHeading, mdLink, mdProfileLinks, mdQuote, mdTitledSection, MD_EMPTY_MARKER, mdDocument } from "./format";
import { pageFacts, twinBaseFacts, twinIdentity } from "./models";
import { LLMS_TXT_INDEX } from "@/domain/public-documents";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { absoluteUrl } from "@/domain/urls";

// types
import type { PagePath } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList, ExperienceSeo } from "@/features/experience/domain/models";
import type { StaticPageProjection } from "@/domain/pages";
import type { MarkdownTwin } from "./models";

export type HomeMdInput = { readonly experienceList: ExperienceList };
export type EducationMdInput = { readonly educationList: EducationList };
export type ContactMdInput = Record<never, never>;

interface ExperienceMdInput {
  readonly seo: ExperienceSeo;
}

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/public-documents";
import { CONTACT_EMAIL, HOME_LOCATION, NOT_FOUND_COPY, SOCIAL_PROFILES } from "@/domain/site";

// Error prose belongs to the English source document, so it never depends on the visitor's locale.
// One message per state keeps the 404 and 503 documents the same shape: a heading, the message,
// and the same dead-end escape back into the site.
const NOT_FOUND_MESSAGE = "No page for this address.";
const UNAVAILABLE_MESSAGE = "The required portfolio content could not be loaded. Please try again shortly.";

// Standalone twins carry their citation target in the body; aggregated documents provide their own
// source link
const canonicalSourceLink = (canonical: string) => mdLink("Canonical HTML", canonical);

const staticTwinLink = (path: PagePath) => mdLink(STATIC_PAGES[path].label, absoluteUrl(STATIC_PAGES[path].mdHref));

const AI_INDEX_MARKDOWN_LINKS: ReadonlyArray<string> = [mdLink(LLMS_TXT_INDEX.name, LLMS_TXT_INDEX.url)];

// Sibling twins for a static page, plus the AI index (excludes self)
const twinIndexLinks = (pagePath: PagePath) =>
  mdBulletList([
    ...Array.map(
      Array.filter(STATIC_PAGE_PATHS, (path) => path !== pagePath),
      staticTwinLink
    ),
    ...AI_INDEX_MARKDOWN_LINKS,
  ]);

export const navigationSection = (links: string) => mdTitledSection("Related documents", links);

export const pagesSection = (pagePath: PagePath) => navigationSection(twinIndexLinks(pagePath));

// Detail twins share one Related documents section: the home twin plus the AI index
export const DETAIL_PAGES_SECTION = navigationSection(mdBulletList([staticTwinLink(HOME_PATH), ...AI_INDEX_MARKDOWN_LINKS]));

// A dead-end (404/503) twin escapes back into the site through the home twin and the AI index
export const DEAD_END_ESCAPE_LINE = `${escapeMdInline("See")} ${staticTwinLink(HOME_PATH)} ${escapeMdInline("or")} ${mdLink(LLMS_TXT_INDEX.name, LLMS_TXT_INDEX.url)}.`;

// Optional frontmatter stays absent instead of publishing empty values or fabricated resources
const optionalFacts = (fields: ReadonlyArray<readonly [string, Option.Option<string>]>) =>
  pipe(
    fields,
    Array.map(([key, value]) => Option.map(value, (fact) => [key, fact] as const)),
    Array.getSomes,
    Record.fromEntries
  );

const screenshotFacts = (screenshot: ExperienceSeo["screenshot"], title: string) =>
  Option.match(screenshot, {
    onNone: Record.empty<string, string>,
    onSome: ({ src, mime, width, height }) => ({
      image: src,
      image_alt: experienceImageAltSource(title),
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

const staticTwinDocument = (pagePath: PagePath, sections: (copy: StaticPageProjection) => ReadonlyArray<string>): MarkdownTwin => {
  const copy = sourceStaticPage(pagePath);

  return {
    facts: pageFacts(copy),
    body: mdBody([
      mdHeading(1, copy.heading),
      mdQuote(copy.description),
      canonicalSourceLink(copy.canonical),
      escapeMd(copy.intro),
      ...sections(copy),
      pagesSection(copy.path),
    ]),
  };
};

export const buildHomeMd = (input: HomeMdInput): MarkdownTwin => {
  const { experienceList } = input;
  const [employment, projects] = partitionExperiences(experienceList);

  return staticTwinDocument(HOME_PATH, () => [
    mdTitledSection("Experience", twinLines(employment)),
    mdTitledSection("Portfolio Projects", twinLines(projects)),
  ]);
};

export const buildEducationMd = (input: EducationMdInput): MarkdownTwin => {
  const { educationList } = input;
  return staticTwinDocument(EDUCATION_PATH, () => [schoolSections(educationList), DOCUMENTS_SECTION]);
};

// The contact page reads no portfolio dataset, so its content is the empty record
export const buildContactMd = (_content: ContactMdInput): MarkdownTwin => staticTwinDocument(CONTACT_PATH, (copy) => [contactChannels(copy.canonical)]);

// Builds the Markdown twin for an experience detail page
export const buildExperienceMd = ({ seo }: ExperienceMdInput): MarkdownTwin => {
  const { experience, canonical, title, description } = seo;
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
      ...twinIdentity(seo),
      type: isEmployment(experience) ? "work-experience" : "project",
      role: inlineText(role),
      company: inlineText(company),
      year: inlineText(year),
      ...optionalFacts([
        ["skills", pipe(skillsText, Option.liftPredicate(String.isNonEmpty))],
        ...Array.map(resources, ([key, , href]) => [key, href] as const),
      ]),
      ...screenshotFacts(seo.screenshot, title),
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
      // An experience with no publishable link gets no Links section at all, rather than an empty one
      Array.match(links, {
        onEmpty: () => "",
        onNonEmpty: (entries) => mdTitledSection("Links", mdBulletList(entries)),
      }),
      DETAIL_PAGES_SECTION,
    ]),
  };
};

// The document a twin route serves when the address names no page: the same heading, message and
// dead-end escape as every other failure document, with only the identity facts it can claim
const NOT_FOUND_TITLE = NOT_FOUND_COPY.title;

export const NOT_FOUND_TWIN = {
  facts: twinBaseFacts(NOT_FOUND_TITLE, NOT_FOUND_MESSAGE),
  body: mdBody([mdHeading(1, NOT_FOUND_TITLE), NOT_FOUND_MESSAGE, DEAD_END_ESCAPE_LINE]),
};

export const UNAVAILABLE_MARKDOWN_BODY = mdDocument([mdHeading(1, "Content temporarily unavailable"), escapeMd(UNAVAILABLE_MESSAGE), DEAD_END_ESCAPE_LINE]);
