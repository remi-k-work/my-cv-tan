// services, features, and other libraries
import { Option, Schema } from "effect";
import { SiteLanguage } from "@/domain/language";

// constants
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";
import { FALLBACK_LANGUAGE } from "@/domain/language";

type RouteStatus = "pending" | "success" | "error" | "notFound";

// SSR can expose the router-private flag before the public status reaches the render boundary
export type MatchChain = ReadonlyArray<{
  readonly loaderData?: unknown;
  readonly params?: unknown;
  readonly status?: RouteStatus;
  readonly _notFound?: boolean;
}>;

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));
const decodeExperienceLoaderData = Schema.decodeUnknownOption(
  Schema.Struct({ type: Schema.Literal("experience"), experience: Schema.Struct({ slug: Schema.String }) })
);
const decodeExperienceParams = Schema.decodeUnknownOption(Schema.Struct({ slug: Schema.String }));

// TanStack orders the root match first; a missing match or malformed loader data safely falls back to English
export const headLanguage = (matches: MatchChain): SiteLanguage =>
  Option.getOrUndefined(decodeRootLoaderData(matches[0]?.loaderData))?.language ?? FALLBACK_LANGUAGE;

const isNotFoundMatch = (match: MatchChain[number]): boolean => match.status === "notFound" || match._notFound === true;
export const hasNotFoundMatch = (matches: MatchChain): boolean => matches.some(isNotFoundMatch);

// Static routes have neither identity; an Experience route must decode both sides and agree
const hasMatchingExperienceIdentity = (matches: MatchChain): boolean => {
  const leaf = matches[matches.length - 1];
  const params = decodeExperienceParams(leaf?.params);
  const loaderData = decodeExperienceLoaderData(leaf?.loaderData);

  if (Option.isNone(params) && Option.isNone(loaderData)) return true;
  if (Option.isNone(params) || Option.isNone(loaderData)) return false;

  return loaderData.value.experience.slug === params.value.slug;
};

// One completeness check drives both HTTP and HTML robots directives, so they cannot drift apart
export const isIndexableMatchChain = (matches: MatchChain): boolean =>
  matches.length > 1 &&
  matches.every((match) => match.status === "success" && !isNotFoundMatch(match)) &&
  matches[matches.length - 1]?.loaderData !== null &&
  matches[matches.length - 1]?.loaderData !== undefined &&
  hasMatchingExperienceIdentity(matches);

export const headRobots = (matches: MatchChain) => (isIndexableMatchChain(matches) ? INDEXABLE_ROBOTS : NOINDEX_FOLLOW);
