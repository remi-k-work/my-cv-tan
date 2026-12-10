// services, features, and other libraries
import { Option, Schema } from "effect";
import { canonicalLink } from "@/domain/links";
import { SiteLanguage } from "@/domain/language";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { JsonLdObject } from "./structured-data";

export type MetaTag =
  | { readonly charSet: "utf-8" }
  | { readonly title: string }
  | { readonly name: string; readonly content: string }
  | { readonly property: string; readonly content: string }
  | { readonly "script:ld+json": JsonLdObject };

// Flat head elements consumed by TanStack Router route head() functions
export interface PageHead {
  readonly meta: Array<MetaTag>;
  readonly links: Array<LinkTag>;
}

export type RouteStatus = "pending" | "success" | "error" | "notFound";

// SSR can expose the router-private flag before the public status reaches the render boundary
export type MatchChain = ReadonlyArray<{ readonly loaderData?: unknown; readonly status?: RouteStatus; readonly _notFound?: boolean }>;

export interface RouteHeadSpec<TData, TAddress extends PageAddress<string> = PageAddress<string>> {
  readonly loaderData: TData;
  readonly matches: MatchChain;
  readonly address: TAddress;
  readonly build: (loaderData: NonNullable<TData>, localizer: Localizer, address: TAddress) => PageHead;
}

// constants
import { AI_INDEX_LINK, ME_LINKS, SITEMAP_LINK } from "@/domain/links";
import { AVATAR, BRANDED_TITLE, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME, UNAVAILABLE_COPY } from "@/domain/site";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { FALLBACK_LANGUAGE } from "@/domain/language";

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));

// TanStack orders the root match first; a missing match or malformed loader data safely falls back to English
export const headLanguage = (matches: MatchChain): SiteLanguage =>
  Option.getOrUndefined(decodeRootLoaderData(matches[0]?.loaderData))?.language ?? FALLBACK_LANGUAGE;

const isNotFoundMatch = (match: MatchChain[number]): boolean => match.status === "notFound" || match._notFound === true;
const hasNotFoundMatch = (matches: MatchChain): boolean => matches.some(isNotFoundMatch);

// One completeness check drives both HTTP and HTML robots directives, so they cannot drift apart
const isIndexableMatchChain = (matches: MatchChain): boolean =>
  matches.length > 1 &&
  matches.every((match) => match.status === "success" && !isNotFoundMatch(match)) &&
  matches[matches.length - 1]?.loaderData !== null &&
  matches[matches.length - 1]?.loaderData !== undefined;

export const headRobots = (matches: MatchChain) => (isIndexableMatchChain(matches) ? INDEXABLE_ROBOTS : NOINDEX_FOLLOW);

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
const unavailableHead = (canonical: string, { translate }: Localizer): PageHead => ({
  meta: identityMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description)),
  links: [canonicalLink(canonical)],
});

export const routeHead = <TData, TAddress extends PageAddress<string> = PageAddress<string>>(
  { loaderData, matches, address, build }: RouteHeadSpec<TData, TAddress>,
  localizer: Localizer
): PageHead => {
  if (hasNotFoundMatch(matches)) return { meta: [], links: [] };
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(address.canonical, localizer);

  return build(loaderData, localizer, address);
};
