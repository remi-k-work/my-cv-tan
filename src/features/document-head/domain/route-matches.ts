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
const decodePageLoaderData = Schema.decodeUnknownOption(
  Schema.Union([
    Schema.Struct({ type: Schema.Literal("overview"), experienceList: Schema.Array(Schema.Unknown) }),
    Schema.Struct({ type: Schema.Literal("education"), educationList: Schema.Array(Schema.Unknown) }),
    Schema.Struct({ type: Schema.Literal("contact") }),
    Schema.Struct({ type: Schema.Literal("experience"), experience: Schema.Struct({ slug: Schema.String }) }),
  ])
);
const decodePageParams = Schema.decodeUnknownOption(Schema.UndefinedOr(Schema.Struct({ slug: Schema.optionalKey(Schema.String) })));

// Only recognizable Page content authorizes indexing; Experience requests must also agree with the loaded identity
const hasIndexablePageIdentity = (leaf: MatchChain[number] | undefined): boolean => {
  const page = decodePageLoaderData(leaf?.loaderData);
  if (Option.isNone(page)) return false;

  const params = decodePageParams(leaf?.params);
  if (Option.isNone(params)) return false;

  return page.value.type === "experience" ? page.value.experience.slug === params.value?.slug : params.value?.slug === undefined;
};

// Project one chain's language, 404 state, and fail-closed indexing directive
export const routeMatchState = (matches: MatchChain): RouteMatchState => {
  const language = Option.getOrUndefined(decodeRootLoaderData(matches[0]?.loaderData))?.language ?? FALLBACK_LANGUAGE;
  const leaf = matches[matches.length - 1];
  let notFound = false;
  // A root-only chain has no leaf whose loaded data can authorize indexing
  let succeeded = matches.length > 1;

  for (const match of matches) {
    notFound ||= match.status === "notFound" || match._notFound === true;
    succeeded &&= match.status === "success";
  }

  const indexable = succeeded && !notFound && hasIndexablePageIdentity(leaf);
  return { language, notFound, robots: indexable ? INDEXABLE_ROBOTS : NOINDEX_FOLLOW };
};
