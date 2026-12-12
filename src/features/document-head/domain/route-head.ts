// services, features, and other libraries
import { canonicalLink } from "@/domain/links";
import { identityMeta, pageHead } from "./page-head";
import { hasNotFoundMatch, isIndexableMatchChain } from "./route-matches";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { MatchChain } from "./route-matches";
import type { MetaTag, PageHead } from "./page-head";
import type { PageAddressFor, PageContent, PageHeadInput } from "./page-content";

// A known Page carries the address its own Page content owns; only an unavailable Page needs a route-supplied address
export type RouteHeadSpec =
  | { readonly page: PageHeadInput; readonly matches: MatchChain }
  | { readonly page: null | undefined; readonly matches: MatchChain; readonly address: PageAddress };

export interface RouteHeadInput<Content extends PageContent> {
  readonly page: Content | null | undefined;
  readonly address: PageAddressFor<Content>;
  readonly matches: MatchChain;
}

// constants
import { AI_INDEX_LINK, SITEMAP_URL } from "@/domain/links";
import { AVATAR, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME, SOCIAL_LINKS, UNAVAILABLE_COPY } from "@/domain/site";
import { NOINDEX_FOLLOW } from "@/domain/indexing";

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
  { rel: "sitemap", href: SITEMAP_URL },
  ...SOCIAL_LINKS.map((href): LinkTag => ({ rel: "me", href })),
  AI_INDEX_LINK,
];

// The root head publishes the conservative directive; a leaf must explicitly replace it before its page can be indexed
export const rootHead = (matches: MatchChain, { translate }: Localizer): PageHead => {
  const copy = hasNotFoundMatch(matches) ? NOT_FOUND_COPY : { title: HOME_TITLE, description: SITE_DESCRIPTION };

  return {
    meta: [...SHELL_META, ...identityMeta(translate(copy.title), translate(copy.description), NOINDEX_FOLLOW)],
    links: ROOT_LINKS,
  };
};

// An unavailable page retains its canonical; a not-found address has none to publish
const unavailableHead = (canonical: string, { translate }: Localizer): PageHead => ({
  meta: identityMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), NOINDEX_FOLLOW),
  links: [canonicalLink(canonical)],
});

export const routeHead = (spec: RouteHeadSpec, localizer: Localizer): PageHead => {
  if (hasNotFoundMatch(spec.matches)) return { meta: [], links: [] };
  if (spec.page === null || spec.page === undefined) return unavailableHead(spec.address.canonical, localizer);
  if (!isIndexableMatchChain(spec.matches)) return unavailableHead(spec.page.address.canonical, localizer);

  return pageHead(spec.page, localizer);
};
