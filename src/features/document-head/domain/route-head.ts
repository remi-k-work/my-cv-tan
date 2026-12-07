// services, features, and other libraries
import { unavailableHead } from "@/features/html-unavailable-fallback/domain/unavailable-head";
import { identityMeta } from "./identity-meta";
import { hasNotFoundMatch, isIndexableMatchChain } from "./route-state";

// types
import type { LinkTag } from "@/domain/link-header";
import type { Localizer } from "@/domain/models";
import type { MatchChain, MetaTag, PageHead, RouteHeadSpec } from "./models";

// constants
import { AI_INDEX_LINK, ME_LINKS, SITEMAP_LINK } from "@/domain/links";
import { AVATAR, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME } from "@/domain/site";

const SHELL_META: ReadonlyArray<MetaTag> = [
  { charSet: "utf-8" },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  { name: "theme-color", content: "#1d2549" },
  { name: "author", content: SITE_NAME },
];

const ROOT_LINKS: ReadonlyArray<LinkTag> = [
  { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: AVATAR.src },
  SITEMAP_LINK,
  ...ME_LINKS,
  AI_INDEX_LINK,
];

export const rootHead = (matches: MatchChain, { translate }: Localizer): PageHead => ({
  meta: [
    ...SHELL_META,
    ...(hasNotFoundMatch(matches)
      ? identityMeta(translate(NOT_FOUND_COPY.title), translate(NOT_FOUND_COPY.description))
      : identityMeta(translate(HOME_TITLE), translate(SITE_DESCRIPTION))),
  ],
  links: [...ROOT_LINKS],
});

export const routeHead = <TData>({ loaderData, matches, pagePath, build }: RouteHeadSpec<TData>, localizer: Localizer): PageHead => {
  if (hasNotFoundMatch(matches)) return { meta: [], links: [] };
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(pagePath, localizer);

  return build(loaderData, localizer);
};
