// services, features, and other libraries
import { Option, Schema } from "effect";
import { SiteLanguage } from "@/domain/language";

// types
import type { RobotsDirective } from "@/domain/indexing";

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

export interface RouteMatchState {
  readonly language: SiteLanguage;
  readonly notFound: boolean;
  readonly robots: RobotsDirective;
}

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));
const decodeExperienceLoaderData = Schema.decodeUnknownOption(
  Schema.Struct({ type: Schema.Literal("experience"), experience: Schema.Struct({ slug: Schema.String }) })
);
const decodeExperienceParams = Schema.decodeUnknownOption(Schema.Struct({ slug: Schema.String }));

const isNotFoundMatch = (match: MatchChain[number]): boolean => match.status === "notFound" || match._notFound === true;

// Static routes have neither identity; an Experience route must decode both sides and agree
const hasMatchingExperienceIdentity = (matches: MatchChain): boolean => {
  const leaf = matches[matches.length - 1];
  const params = Option.getOrUndefined(decodeExperienceParams(leaf?.params));
  const loaderData = Option.getOrUndefined(decodeExperienceLoaderData(leaf?.loaderData));

  if (params === undefined || loaderData === undefined) return params === undefined && loaderData === undefined;
  return loaderData.experience.slug === params.slug;
};

// Project one chain's language, 404 state, and fail-closed indexing directive
export const routeMatchState = (matches: MatchChain): RouteMatchState => {
  const language = Option.getOrUndefined(decodeRootLoaderData(matches[0]?.loaderData))?.language ?? FALLBACK_LANGUAGE;
  const leaf = matches[matches.length - 1];
  let notFound = false;
  // A root-only chain has no leaf whose loaded data can authorize indexing
  let succeeded = matches.length > 1;

  for (const match of matches) {
    notFound ||= isNotFoundMatch(match);
    succeeded &&= match.status === "success";
  }

  const indexable = succeeded && !notFound && leaf?.loaderData !== null && leaf?.loaderData !== undefined && hasMatchingExperienceIdentity(matches);
  return { language, notFound, robots: indexable ? INDEXABLE_ROBOTS : NOINDEX_FOLLOW };
};
