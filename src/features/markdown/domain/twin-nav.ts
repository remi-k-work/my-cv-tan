// services, features, and other libraries
import { Array } from "effect";
import { mdBulletList, mdLink, mdTitledSection } from "./format";
import { escapeMdInline } from "./escape";
import { absoluteUrl } from "@/domain/urls";

// types
import type { PagePath } from "@/domain/models";

// constants
import { HOME_PATH } from "@/domain/constants";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { AI_DISCOVERY_INDEXES, LLMS_TXT_INDEX } from "@/domain/discovery";

export const AI_INDEX_MARKDOWN_LINKS: ReadonlyArray<string> = Array.map(AI_DISCOVERY_INDEXES, ({ name, url }) => mdLink(name, url));

// Standalone twins carry their citation target in the body; aggregated documents provide their own Source link
export const canonicalSourceLink = (canonical: string) => mdLink("Canonical HTML", canonical);

const staticTwinLink = (path: PagePath) => mdLink(STATIC_PAGES[path].label, absoluteUrl(STATIC_PAGES[path].mdHref));

// Sibling twins for a static page, plus AI indexes (excludes self)
const twinIndexLinks = (pagePath: PagePath) =>
  mdBulletList([
    ...Array.map(
      Array.filter(STATIC_PAGE_PATHS, (path) => path !== pagePath),
      staticTwinLink
    ),
    ...AI_INDEX_MARKDOWN_LINKS,
  ]);

const navigationSection = (links: string) => mdTitledSection("Related documents", links);

export const pagesSection = (pagePath: PagePath) => navigationSection(twinIndexLinks(pagePath));

// Detail twins share one Related documents section: the home twin plus the AI indexes, never the page itself
export const DETAIL_PAGES_SECTION = navigationSection(mdBulletList([staticTwinLink(HOME_PATH), ...AI_INDEX_MARKDOWN_LINKS]));

// A dead-end (404/503) twin escapes back into the site through the home twin and the AI index
export const DEAD_END_ESCAPE_LINE = `${escapeMdInline("See")} ${staticTwinLink(HOME_PATH)} ${escapeMdInline("or")} ${mdLink(LLMS_TXT_INDEX.name, LLMS_TXT_INDEX.url)}.`;
