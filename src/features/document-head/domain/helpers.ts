// services, features, and other libraries
import { Option, Schema } from "effect";
import { SiteLanguage } from "@/domain/language";

// types
import type { MatchChain } from "./models";

import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";
import { FALLBACK_LANGUAGE } from "@/domain/language";

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));

// TanStack orders the root match first; a missing match or malformed loader data safely falls back to English
export const headLanguage = (matches: MatchChain): SiteLanguage => {
  const [root] = matches;
  if (root === undefined) return FALLBACK_LANGUAGE;

  return Option.getOrUndefined(decodeRootLoaderData(root.loaderData))?.language ?? FALLBACK_LANGUAGE;
};

export const isNotFoundMatch = (match: MatchChain[number]): boolean => match.status === "notFound" || match._notFound === true;

// One completeness check drives both HTTP and HTML robots directives, so they cannot drift apart
export const isIndexableMatchChain = (matches: MatchChain): boolean =>
  matches.length > 1 &&
  matches.every(
    (match, index) => match.status === "success" && !isNotFoundMatch(match) && (index === 0 || (match.loaderData !== null && match.loaderData !== undefined))
  );

export const headRobots = (matches: MatchChain) => (isIndexableMatchChain(matches) ? INDEXABLE_ROBOTS : NOINDEX_FOLLOW);
