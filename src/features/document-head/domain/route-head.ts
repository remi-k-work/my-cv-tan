// services, features, and other libraries
import { absoluteUrl } from "@/domain/urls";
import { hasNotFoundMatch, isIndexableMatchChain } from "./route-state";

// types
import type { LinkTag } from "@/domain/link-header";
import type { Localizer } from "@/domain/models";
import type { MatchChain, MetaTag, PageHead, RouteHeadSpec } from "./models";

// constants
import { AI_INDEX_LINK, canonicalLink, ME_LINKS, SITEMAP_LINK } from "@/domain/links";
import { AVATAR, BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME, UNAVAILABLE_COPY } from "@/domain/site";
import { NOINDEX_FOLLOW } from "@/domain/constants";

const SHELL_META: ReadonlyArray<MetaTag> = [
  { charSet: "utf-8" },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  { name: "theme-color", content: "#1d2549" },
  { name: "author", content: SITE_NAME },
];

const ROOT_LINKS: ReadonlyArray<LinkTag> = [
  { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
  { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: AVATAR.src },
  SITEMAP_LINK,
  ...ME_LINKS,
  AI_INDEX_LINK,
];

// A leaf must explicitly replace this conservative directive before its page can be indexed
const identityMeta = (title: string, description: string): Array<MetaTag> => [
  { title: BRANDED_TITLE(title) },
  { name: "description", content: description },
  { name: "robots", content: NOINDEX_FOLLOW },
];

export const rootHead = (matches: MatchChain, { translate }: Localizer): PageHead => {
  const copy = hasNotFoundMatch(matches) ? NOT_FOUND_COPY : { title: HOME_TITLE, description: SITE_DESCRIPTION };

  return {
    meta: [...SHELL_META, ...identityMeta(translate(copy.title), translate(copy.description))],
    links: [...ROOT_LINKS],
  };
};

// An unavailable page retains its canonical; a not-found address has none to publish
const unavailableHead = (pagePath: string, { translate }: Localizer): PageHead => ({
  meta: identityMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description)),
  links: [canonicalLink(absoluteUrl(pagePath))],
});

export const routeHead = <TData>({ loaderData, matches, pagePath, build }: RouteHeadSpec<TData>, localizer: Localizer): PageHead => {
  if (hasNotFoundMatch(matches)) return { meta: [], links: [] };
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(pagePath, localizer);

  return build(loaderData, localizer);
};
