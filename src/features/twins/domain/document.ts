// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { escapeMd, mdBody, mdBulletList, mdDocument, mdHeading, mdLink, mdTitledSection, escapeMdInline } from "@/domain/markdown";

// types
import type { PageIdentity } from "@/domain/models";
import type { StaticPagePath } from "@/domain/pages";

export interface Twin {
  readonly facts: Readonly<Record<string, string>>;
  readonly body: string;
}

// constants
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { AI_INDEX } from "@/domain/links";
import { BRANDED_TITLE, NOT_FOUND_COPY, SITE_NAME } from "@/domain/site";

const YAML_UNSAFE_CHARACTERS = /[\u007f-\u009f\u2028\u2029]/g;

// JSON quoting leaves these characters literal, so escape them for YAML double-quoted scalars
const yamlValue = (value: string) => JSON.stringify(value).replace(YAML_UNSAFE_CHARACTERS, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);

const frontmatter = (fields: Readonly<Record<string, string>>) =>
  pipe(
    Record.toEntries(fields),
    Array.map(([key, value]) => `${key}: ${yamlValue(value)}`),
    (lines) => Array.join(["---", ...lines, "---"], "\n")
  );

export const twinDocument = ({ facts, body }: Twin) => mdDocument([frontmatter(facts), body]);

// Every Twin is an English source document: its `lang` fact names the source language
const twinBaseFacts = (title: string, description: string) =>
  ({
    title: BRANDED_TITLE(title),
    description,
    author: SITE_NAME,
    lang: SOURCE_LANGUAGE,
  }) as const;

export const twinIdentity = ({ title, description, canonical }: PageIdentity) => ({
  ...twinBaseFacts(title, description),
  canonical,
});

export const canonicalSourceLink = (canonical: string) => mdLink("Canonical HTML", canonical);
const staticTwinLink = (path: StaticPagePath) => mdLink(STATIC_PAGES[path].label, absoluteUrl(STATIC_PAGES[path].twinPath));
const AI_INDEX_NAVIGATION = mdLink(AI_INDEX.name, AI_INDEX.url);

const navigationSection = (links: string) => mdTitledSection("Related documents", links);

// Sibling Twins for a static page, plus the AI index (excludes self)
export const staticTwinNavigation = (pagePath: StaticPagePath) =>
  navigationSection(
    mdBulletList([
      ...Array.map(
        Array.filter(STATIC_PAGE_PATHS, (path) => path !== pagePath),
        staticTwinLink
      ),
      AI_INDEX_NAVIGATION,
    ])
  );

export const EXPERIENCE_TWIN_NAVIGATION = navigationSection(mdBulletList([staticTwinLink("/"), AI_INDEX_NAVIGATION]));
const FALLBACK_NAVIGATION = `${escapeMdInline("See")} ${staticTwinLink("/")} ${escapeMdInline("or")} ${AI_INDEX_NAVIGATION}.`;

// Error prose belongs to the English source document, so it never depends on the visitor's locale
const NOT_FOUND_MESSAGE = "No page for this address.";
export const NOT_FOUND_TWIN: Twin = {
  facts: twinBaseFacts(NOT_FOUND_COPY.title, NOT_FOUND_MESSAGE),
  body: mdBody([mdHeading(1, NOT_FOUND_COPY.title), NOT_FOUND_MESSAGE, FALLBACK_NAVIGATION]),
};
export const UNAVAILABLE_TWIN_BODY = mdDocument([
  mdHeading(1, "Content temporarily unavailable"),
  escapeMd("The required portfolio content could not be loaded. Please try again shortly."),
  FALLBACK_NAVIGATION,
]);
