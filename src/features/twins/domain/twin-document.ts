// services, features, and other libraries
import { Array, Record, String, pipe } from "effect";
import { escapeMd, escapeMdInline, mdBody, mdBulletList, mdDocument, mdHeading, mdLink, mdTitledSection } from "@/domain/markdown";
import { staticPageAddress } from "@/domain/pages";

// types
import type { PageIdentity } from "@/domain/models";
import type { StaticPagePath } from "@/domain/pages";

export interface Twin {
  readonly facts: Readonly<Record<string, string>>;
  readonly body: string;
}

// constants
import { AI_INDEX } from "@/domain/links";
import { STATIC_PAGES } from "@/domain/pages";
import { HOME_PATH, STATIC_PAGE_PATHS } from "@/domain/page-paths";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { BRANDED_TITLE, NOT_FOUND_COPY, SITE_NAME } from "@/domain/site";

const YAML_UNSAFE_CHARACTERS = /[\u007f-\u009f\u2028\u2029]/g;
// The per-match callback is a platform boundary, and a regex-matched single character always has a code at index 0
const yamlValue = (value: string) =>
  JSON.stringify(value).replace(YAML_UNSAFE_CHARACTERS, (char) => `\\u${String.padStart(char.charCodeAt(0).toString(16), 4, "0")}`);

const frontmatter = (fields: Readonly<Record<string, string>>) =>
  pipe(
    Record.toEntries(fields),
    Array.map(([key, value]) => `${key}: ${yamlValue(value)}`),
    (lines) => Array.join(["---", ...lines, "---"], "\n")
  );

export const twinDocument = ({ facts, body }: Twin) => mdDocument([frontmatter(facts), body]);

export const twinFrontmatter = ({ title, description, canonical }: PageIdentity) => ({
  title: BRANDED_TITLE(title),
  description,
  author: SITE_NAME,
  lang: SOURCE_LANGUAGE,
  canonical,
});

export const canonicalSourceLink = (canonical: string) => mdLink("Canonical HTML", canonical);
const staticTwinLink = (path: StaticPagePath) => mdLink(STATIC_PAGES[path].label, staticPageAddress(path).twinUrl);
const AI_INDEX_NAVIGATION = mdLink(AI_INDEX.name, AI_INDEX.url);
const navigationSection = (links: string) => mdTitledSection("Related documents", links);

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

export const EXPERIENCE_TWIN_NAVIGATION = navigationSection(mdBulletList([staticTwinLink(HOME_PATH), AI_INDEX_NAVIGATION]));
const FALLBACK_NAVIGATION = `${escapeMdInline("See")} ${staticTwinLink(HOME_PATH)} ${escapeMdInline("or")} ${AI_INDEX_NAVIGATION}.`;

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
