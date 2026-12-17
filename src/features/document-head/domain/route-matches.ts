// services, features, and other libraries
import { Array, Option, Schema } from "effect";
import { SiteLanguage } from "@/domain/language";
import { ExperienceSlug } from "@/features/experience/domain/models";

// types
type RouteStatus = "pending" | "success" | "error" | "notFound";
export type PageLoaderData = typeof PageLoaderData.Type;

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
  readonly indexable: boolean;
}

// constants
import { FALLBACK_LANGUAGE } from "@/domain/language";

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));

// Indexing checks list shapes without decoding and copying entries that only Page head construction reads
const UnknownList = Schema.Unknown.pipe(Schema.refine((value): value is ReadonlyArray<unknown> => Array.isArray(value)));

const PageLoaderData = Schema.Union([
  Schema.Struct({ type: Schema.Literal("overview"), employment: UnknownList, portfolio: UnknownList }),
  Schema.Struct({ type: Schema.Literal("education"), educationList: UnknownList }),
  Schema.Struct({ type: Schema.Literal("contact") }),
  Schema.Struct({ type: Schema.Literal("experience"), experience: Schema.Struct({ slug: ExperienceSlug }) }),
]);

const decodePageLoaderData = Schema.decodeUnknownOption(PageLoaderData);
const decodePageParams = Schema.decodeUnknownOption(Schema.UndefinedOr(Schema.Struct({ slug: Schema.optionalKey(Schema.String) })));

// Only recognizable Page content authorizes indexing; publication applies Crawl policy before loaders expose an
// Experience, and its decoded slug grammar excludes reserved route namespaces; this seam verifies identity agreement
const hasIndexablePageIdentity = (leaf: MatchChain[number] | undefined): boolean => {
  const page = Option.getOrUndefined(decodePageLoaderData(leaf?.loaderData));
  if (page === undefined) return false;

  // Undefined params are valid, so retain the Option tag that distinguishes them from malformed params
  const params = decodePageParams(leaf?.params);
  if (Option.isNone(params)) return false;

  if (page.type !== "experience") return params.value?.slug === undefined;

  const requestedSlug = params.value?.slug;
  return requestedSlug !== undefined && page.experience.slug === requestedSlug;
};

// Project one chain's language, 404 state, and fail-closed indexing decision
export const routeMatchState = (matches: MatchChain): RouteMatchState => {
  const language = Option.getOrUndefined(decodeRootLoaderData(matches[0]?.loaderData))?.language ?? FALLBACK_LANGUAGE;
  // A root-only chain has no Page leaf, even if malformed root data resembles Page content
  const hasPageLeaf = matches.length > 1;
  const leaf = hasPageLeaf ? matches[matches.length - 1] : undefined;
  const notFound = Array.some(matches, (match) => match.status === "notFound" || match._notFound === true);
  const succeeded = hasPageLeaf && Array.every(matches, (match) => match.status === "success");

  return { language, notFound, indexable: succeeded && !notFound && hasIndexablePageIdentity(leaf) };
};
