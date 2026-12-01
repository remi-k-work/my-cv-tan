// services, features, and other libraries
import { Option, Schema } from "effect";
import { SiteLanguage, DEFAULT_LANGUAGE } from "@/domain/language";
import { localizerFor } from "@/lib/gt-translations";
import { emptyHead, unavailableHead } from "./error-head";

// types
import type { Localizer } from "@/domain/models";
import type { PageHead } from "./models";

// The route statuses a TanStack match reports
export type RouteStatus = "pending" | "success" | "error" | "notFound";

// The slice of a TanStack match chain the head resolvers read. `_notFound` is router-private, but
// it is the only signal available when a loader throws notFound()
export type MatchChain = ReadonlyArray<{ readonly loaderData?: unknown; readonly status?: RouteStatus; readonly _notFound?: boolean }>;

// Everything one route's head() hands the shared resolver, which decides between a real head, an
// error head and an empty one before delegating to the route's own builder
interface RouteHeadSpec<TData> {
  readonly loaderData: TData;
  readonly matches: MatchChain;
  readonly matchStatus: RouteStatus;
  readonly fallbackPath: string;
  readonly build: (loaderData: NonNullable<TData>, translation: Localizer) => PageHead;
}

// constants
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));

// TanStack orders the root match first; a missing match or malformed loader data safely falls back
// to English; the only Option left is the codec's own answer, unwrapped once
export const headLanguage = (matches: MatchChain): SiteLanguage => {
  const [root] = matches;
  if (root === undefined) return DEFAULT_LANGUAGE;

  return Option.getOrUndefined(decodeRootLoaderData(root.loaderData))?.language ?? DEFAULT_LANGUAGE;
};

export const isNotFoundMatch = (match: MatchChain[number]): boolean => match.status === "notFound" || match._notFound === true;

// One completeness check drives both HTTP and HTML robots directives, so they cannot drift apart
const isIndexableMatchChain = (matches: MatchChain): boolean =>
  // Root loader data may still be resolving while headLanguage uses its safe English fallback
  matches.length > 1 &&
  matches.every((match) => match.status === "success" && !isNotFoundMatch(match)) &&
  matches.slice(1).every(({ loaderData }) => loaderData !== null && loaderData !== undefined);

export const headRobots = (matches: MatchChain) => (isIndexableMatchChain(matches) ? INDEXABLE_ROBOTS : NOINDEX_FOLLOW);
const hasNotFound = (matchStatus: RouteStatus, matches: MatchChain): boolean => matchStatus === "notFound" || matches.some(isNotFoundMatch);

// Builds route head metadata, suppressing stale data on errors and delegating 404s to root
export const routeHead = <TData>({ loaderData, matches, matchStatus, fallbackPath, build }: RouteHeadSpec<TData>): PageHead => {
  // Root boundary owns 404 metadata so stale leaf data cannot overwrite a not-found state
  if (hasNotFound(matchStatus, matches)) return emptyHead();

  // Resolve the translator once at the request boundary; every pure builder below receives it
  const translation = localizerFor(headLanguage(matches));

  // The one indexability check headRobots shares, so the HTML and HTTP directives cannot drift:
  // a stale leaf (pending/error) or an unresolved loader keeps the fail-closed noindex head
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(fallbackPath, translation);

  return build(loaderData, translation);
};
