// services, features, and other libraries
import { Array, Option, Record, String, pipe } from "effect";
import { isEmployment, partitionExperiences } from "@/features/experience/domain/helpers";
import { staticPageCopy } from "@/domain/pages";
import { experienceImageAlt, experienceKeywords, experienceLinks, inlineText } from "@/features/experience/domain/seo";
import { experienceLines } from "./catalogue";
import { escapeMd, escapeMdInline } from "./escape";
import { mdBody, mdBulletList, mdDocumentLinks, mdFact, mdHeading, mdLink, mdProfileLinks, mdQuote, mdTitledSection } from "./format";
import { pageFacts, twinIdentity } from "./models";
import { canonicalSourceLink, pagesSection } from "./twin-nav";
import { translateSource } from "@/domain/helpers";

// types
import type { PagePath } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { StaticPageCopy } from "@/domain/pages";
import type { ExperienceSeo } from "@/features/experience/domain/models";
import type { MarkdownTwin, PageDocumentContent, TwinOptions } from "./models";

export type HomeMdInput = TwinOptions & { readonly experienceList: ExperienceList };
export type EducationMdInput = TwinOptions & { readonly educationList: EducationList };
export type ContactMdInput = TwinOptions;

interface ExperienceMdInput extends TwinOptions {
  readonly seo: ExperienceSeo;
}

type PageDocumentBuilder<P extends PagePath> = (content: PageDocumentContent[P], options: TwinOptions) => MarkdownTwin;

// constants
import { CONTACT_PATH, DEFAULT_LANGUAGE, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/discovery";
import { CONTACT_EMAIL, HOME_LOCATION, SOCIAL_PROFILES } from "@/domain/site";
import { MD_EMPTY_MARKER } from "./format";
import { DETAIL_PAGES_SECTION } from "./twin-nav";

// Standalone twins carry their canonical citation and sibling nav; embedded companion twins omit them
const navBlock = (includeNavigation: boolean, render: () => string) => (includeNavigation ? render() : "");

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
      image_alt: experienceImageAlt(title, DEFAULT_LANGUAGE),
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

const staticTwinDocument = (
  { includeNavigation = true }: TwinOptions,
  pagePath: PagePath,
  sections: (copy: StaticPageCopy) => ReadonlyArray<string>
): MarkdownTwin => {
  const copy = staticPageCopy(pagePath, DEFAULT_LANGUAGE, translateSource);

  return {
    facts: pageFacts(copy),
    body: mdBody([
      mdHeading(1, copy.heading),
      mdQuote(copy.description),
      navBlock(includeNavigation, () => canonicalSourceLink(copy.canonical)),
      escapeMd(copy.intro),
      ...sections(copy),
      navBlock(includeNavigation, () => pagesSection(copy.path)),
    ]),
  };
};

export const buildHomeMd = (input: HomeMdInput): MarkdownTwin => {
  const { experienceList } = input;
  const [employment, projects] = partitionExperiences(experienceList);

  return staticTwinDocument(input, HOME_PATH, () => [
    mdTitledSection("Experience", experienceLines({ experiences: employment, mode: "twin" })),
    mdTitledSection("Portfolio Projects", experienceLines({ experiences: projects, mode: "twin" })),
  ]);
};

export const buildEducationMd = (input: EducationMdInput): MarkdownTwin => {
  const { educationList } = input;
  return staticTwinDocument(input, EDUCATION_PATH, () => [schoolSections(educationList), DOCUMENTS_SECTION]);
};

export const buildContactMd = (input: ContactMdInput): MarkdownTwin => staticTwinDocument(input, CONTACT_PATH, (copy) => [contactChannels(copy.canonical)]);

// Builds the Markdown twin for an experience detail page
export const buildExperienceMd = ({ seo, includeNavigation = true }: ExperienceMdInput): MarkdownTwin => {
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
      navBlock(includeNavigation, () => canonicalSourceLink(canonical)),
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
      navBlock(includeNavigation, () => DETAIL_PAGES_SECTION),
    ]),
  };
};

const PAGE_DOCUMENT_BUILDERS: { readonly [P in PagePath]: PageDocumentBuilder<P> } = {
  [HOME_PATH]: (content, options) => buildHomeMd({ ...content, ...options }),
  [EDUCATION_PATH]: (content, options) => buildEducationMd({ ...content, ...options }),
  [CONTACT_PATH]: (content, options) => buildContactMd({ ...content, ...options }),
};

export const buildPageDocument = <P extends PagePath>(pagePath: P, content: PageDocumentContent[P], options: TwinOptions = {}): MarkdownTwin =>
  PAGE_DOCUMENT_BUILDERS[pagePath](content, options);
