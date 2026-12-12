// services, features, and other libraries
import { Option, Schema } from "effect";
import { canonicalLink } from "@/domain/links";
import { experiencePageAddress } from "@/domain/experience-address";
import { SiteLanguage } from "@/domain/language";
import { identityMeta, pageHead } from "./page-head";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { MetaTag, PageHead } from "./page-head";
import type { PageHeadInput } from "./page-content";

type RouteStatus = "pending" | "success" | "error" | "notFound";

// SSR can expose the router-private flag before the public status reaches the render boundary
export type MatchChain = ReadonlyArray<{
  readonly loaderData?: unknown;
  readonly params?: unknown;
  readonly status?: RouteStatus;
  readonly _notFound?: boolean;
}>;

// A known Page carries the address its own Page content owns; only an unavailable Page needs a route-supplied address
export type RouteHeadSpec =
  | { readonly page: PageHeadInput; readonly matches: MatchChain }
  | { readonly page: null | undefined; readonly matches: MatchChain; readonly address: PageAddress };

// constants
import { AI_INDEX_LINK, SITEMAP_URL } from "@/domain/links";
import { AVATAR, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME, SOCIAL_LINKS, UNAVAILABLE_COPY } from "@/domain/site";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { FALLBACK_LANGUAGE } from "@/domain/language";

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));
const decodeExperienceLoaderData = Schema.decodeUnknownOption(
  Schema.Struct({ type: Schema.Literal("experience"), experience: Schema.Struct({ slug: Schema.String }) })
);
const decodeExperienceParams = Schema.decodeUnknownOption(Schema.Struct({ slug: Schema.String }));

// TanStack orders the root match first; a missing match or malformed loader data safely falls back to English
export const headLanguage = (matches: MatchChain): SiteLanguage =>
  Option.getOrUndefined(decodeRootLoaderData(matches[0]?.loaderData))?.language ?? FALLBACK_LANGUAGE;

const isNotFoundMatch = (match: MatchChain[number]): boolean => match.status === "notFound" || match._notFound === true;
const hasNotFoundMatch = (matches: MatchChain): boolean => matches.some(isNotFoundMatch);

// Static routes have neither identity; an Experience route must decode both sides and agree
const hasMatchingExperienceIdentity = (matches: MatchChain): boolean => {
  const leaf = matches[matches.length - 1];
  const params = decodeExperienceParams(leaf?.params);
  const loaderData = decodeExperienceLoaderData(leaf?.loaderData);

  if (Option.isNone(params) && Option.isNone(loaderData)) return true;
  if (Option.isNone(params) || Option.isNone(loaderData)) return false;

  return experiencePageAddress(loaderData.value.experience.slug).path === experiencePageAddress(params.value.slug).path;
};

// One completeness check drives both HTTP and HTML robots directives, so they cannot drift apart
const isIndexableMatchChain = (matches: MatchChain): boolean =>
  matches.length > 1 &&
  matches.every((match) => match.status === "success" && !isNotFoundMatch(match)) &&
  matches[matches.length - 1]?.loaderData !== null &&
  matches[matches.length - 1]?.loaderData !== undefined &&
  hasMatchingExperienceIdentity(matches);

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
