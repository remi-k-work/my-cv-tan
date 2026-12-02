// services, features, and other libraries
import { msg } from "gt-i18n";
import { authorLink } from "@/domain/links";

// types
import type { SiteLanguage } from "@/domain/language";
import type { MetaTag, PageHead } from "./models";

// constants
import { AUTHOR_URL, AVATAR, BRANDED_TITLE, HOME_TITLE, SITE_DESCRIPTION, SITE_NAME } from "@/domain/site";
import { NOINDEX_FOLLOW } from "@/lib/http";
import { AI_INDEX_LINKS, ME_LINKS, SITEMAP_LINK } from "@/domain/links";

// Open Graph locale identifiers are not the site's language codes (en -> en_US)
export const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;

// One English source; the dictionary decides how each language describes the same collage
export const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");

export const SHELL_META: ReadonlyArray<MetaTag> = [
  { charSet: "utf-8" },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  { name: "theme-color", content: "#1d2549" },
  { name: "author", content: SITE_NAME },
];

// Fail closed: each indexable leaf must explicitly replace this directive
const DEFAULT_ROOT_META: ReadonlyArray<MetaTag> = [
  { title: BRANDED_TITLE(HOME_TITLE) },
  { name: "description", content: SITE_DESCRIPTION },
  { name: "robots", content: NOINDEX_FOLLOW },
];

export const ROOT_HEAD: PageHead = {
  meta: [...SHELL_META, ...DEFAULT_ROOT_META],
  links: [
    { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
    { rel: "apple-touch-icon", href: AVATAR.src },
    authorLink(AUTHOR_URL),
    SITEMAP_LINK,
    ...ME_LINKS,
    ...AI_INDEX_LINKS,
  ],
  scripts: [],
};
