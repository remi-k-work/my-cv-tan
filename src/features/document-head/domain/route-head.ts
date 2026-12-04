// services, features, and other libraries
import { authorLink, canonicalLink } from "@/domain/links";
import { absoluteUrl } from "@/domain/urls";
import { isIndexableMatchChain, isNotFoundMatch } from "./helpers";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { MatchChain, MetaTag, PageHead, RouteHeadSpec } from "./models";

// constants
import { AI_INDEX_LINK, ME_LINKS, SITEMAP_LINK } from "@/domain/links";
import { AUTHOR_URL, AVATAR, BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME, UNAVAILABLE_COPY } from "@/domain/site";
import { NOINDEX_FOLLOW } from "@/lib/http";

const SHELL_META: ReadonlyArray<MetaTag> = [
  { charSet: "utf-8" },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  { name: "theme-color", content: "#1d2549" },
  { name: "author", content: SITE_NAME },
];

// A leaf must explicitly replace this directive before its page can be indexed.
const ROOT_META: ReadonlyArray<MetaTag> = [
  { title: BRANDED_TITLE(HOME_TITLE) },
  { name: "description", content: SITE_DESCRIPTION },
  { name: "robots", content: NOINDEX_FOLLOW },
];

const ROOT_LINKS: ReadonlyArray<LinkTag> = [
  { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: AVATAR.src },
  authorLink(AUTHOR_URL),
  SITEMAP_LINK,
  ...ME_LINKS,
  AI_INDEX_LINK,
];

const errorHead = (title: string, description: string, links: Array<LinkTag>): PageHead => ({
  meta: [{ title: BRANDED_TITLE(title) }, { name: "robots", content: NOINDEX_FOLLOW }, { name: "description", content: description }],
  links,
  scripts: [],
});

// An unavailable page retains its canonical; a not-found address has none to publish.
export const unavailableHead = (pagePath: string, localizer: Localizer): PageHead => {
  const { translate } = localizer;
  return errorHead(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), [canonicalLink(absoluteUrl(pagePath))]);
};

export const notFoundHead = (localizer: Localizer): PageHead => {
  const { translate } = localizer;
  return errorHead(translate(NOT_FOUND_COPY.title), translate(NOT_FOUND_COPY.description), []);
};

export const rootHead = (matches: MatchChain, localizer: Localizer): PageHead => ({
  meta: [...SHELL_META, ...(matches.some(isNotFoundMatch) ? notFoundHead(localizer).meta : ROOT_META)],
  links: [...ROOT_LINKS],
  scripts: [],
});

export const routeHead = <TData>({ loaderData, matches, matchStatus, pagePath, build }: RouteHeadSpec<TData>, localizer: Localizer): PageHead => {
  if (matchStatus === "notFound" || matches.some(isNotFoundMatch)) return { meta: [], links: [], scripts: [] };
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(pagePath, localizer);

  return build(loaderData, localizer);
};
