// services, features, and other libraries
import { canonicalLink } from "@/domain/links";
import { absoluteUrl } from "@/domain/urls";
import { hasNotFoundMatch, isIndexableMatchChain } from "./route-state";

// types
import type { LinkTag } from "@/domain/link-header";
import type { Localizer } from "@/domain/models";
import type { MatchChain, MetaTag, PageHead, RouteHeadSpec } from "./models";

// constants
import { NOINDEX_FOLLOW } from "@/domain/constants";
import { AI_INDEX_LINK, ME_LINKS, SITEMAP_LINK } from "@/domain/links";
import { AVATAR, BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME, UNAVAILABLE_COPY } from "@/domain/site";

const SHELL_META: ReadonlyArray<MetaTag> = [
  { charSet: "utf-8" },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  { name: "theme-color", content: "#1d2549" },
  { name: "author", content: SITE_NAME },
];

// A leaf must explicitly replace this directive before its page can be indexed.
const rootMeta = (translate: Localizer["translate"]): Array<MetaTag> => [
  { title: BRANDED_TITLE(translate(HOME_TITLE)) },
  { name: "description", content: translate(SITE_DESCRIPTION) },
  { name: "robots", content: NOINDEX_FOLLOW },
];

const ROOT_LINKS: ReadonlyArray<LinkTag> = [
  { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: AVATAR.src },
  SITEMAP_LINK,
  ...ME_LINKS,
  AI_INDEX_LINK,
];

const errorMeta = (title: string, description: string): Array<MetaTag> => [
  { title: BRANDED_TITLE(title) },
  { name: "robots", content: NOINDEX_FOLLOW },
  { name: "description", content: description },
];

// An unavailable page retains its canonical; a not-found address has none to publish.
const unavailableHead = (pagePath: string, { translate }: Localizer): PageHead => ({
  meta: errorMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description)),
  links: [canonicalLink(absoluteUrl(pagePath))],
  scripts: [],
});

export const rootHead = (matches: MatchChain, { translate }: Localizer): PageHead => ({
  meta: [
    ...SHELL_META,
    ...(hasNotFoundMatch(matches) ? errorMeta(translate(NOT_FOUND_COPY.title), translate(NOT_FOUND_COPY.description)) : rootMeta(translate)),
  ],
  links: [...ROOT_LINKS],
  scripts: [],
});

export const routeHead = <TData>({ loaderData, matches, pagePath, build }: RouteHeadSpec<TData>, localizer: Localizer): PageHead => {
  if (hasNotFoundMatch(matches)) return { meta: [], links: [], scripts: [] };
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(pagePath, localizer);

  return build(loaderData, localizer);
};
