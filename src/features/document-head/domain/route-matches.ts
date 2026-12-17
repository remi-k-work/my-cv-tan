// services, features, and other libraries
import { Option, Schema } from "effect";
import { isCrawlableAddress } from "@/domain/crawl-policy";
import { experiencePageAddress } from "@/domain/experience-address";
import { SiteLanguage } from "@/domain/language";
import { ExperienceSlug } from "@/features/experience/domain/models";

// constants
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
  readonly indexable: boolean;
}

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));
// Indexing checks list shapes without decoding and copying entries that only Page head construction reads
const UnknownList = Schema.Unknown.pipe(Schema.refine((value): value is ReadonlyArray<unknown> => Array.isArray(value)));
const PageLoaderData = Schema.Union([
  Schema.Struct({ type: Schema.Literal("overview"), employment: UnknownList, portfolio: UnknownList }),
  Schema.Struct({ type: Schema.Literal("education"), educationList: UnknownList }),
  Schema.Struct({ type: Schema.Literal("contact") }),
  Schema.Struct({ type: Schema.Literal("experience"), experience: Schema.Struct({ slug: ExperienceSlug }) }),
]);
export type PageLoaderData = typeof PageLoaderData.Type;
const decodePageLoaderData = Schema.decodeUnknownOption(PageLoaderData);
const decodePageParams = Schema.decodeUnknownOption(Schema.UndefinedOr(Schema.Struct({ slug: Schema.optionalKey(Schema.String) })));

// Only recognizable Page content authorizes indexing; Experience requests must agree with a crawlable loaded identity
const hasIndexablePageIdentity = (leaf: MatchChain[number] | undefined): boolean => {
  const page = Option.getOrUndefined(decodePageLoaderData(leaf?.loaderData));
  if (page === undefined) return false;

  // Undefined params are valid, so retain the Option tag that distinguishes them from malformed params
  const params = decodePageParams(leaf?.params);
  if (Option.isNone(params)) return false;

  if (page.type !== "experience") return params.value?.slug === undefined;

  const loadedSlug = page.experience.slug;
  const requestedSlug = params.value?.slug;
  return requestedSlug !== undefined && loadedSlug === requestedSlug && isCrawlableAddress(experiencePageAddress(loadedSlug));
};

// Project one chain's language, 404 state, and fail-closed indexing decision
export const routeMatchState = (matches: MatchChain): RouteMatchState => {
  const language = Option.getOrUndefined(decodeRootLoaderData(matches[0]?.loaderData))?.language ?? FALLBACK_LANGUAGE;
  // A root-only chain has no Page leaf, even if malformed root data resembles Page content
  const leaf = matches.length > 1 ? matches[matches.length - 1] : undefined;
  let notFound = false;
  let succeeded = matches.length > 1;

  for (const match of matches) {
    notFound ||= match.status === "notFound" || match._notFound === true;
    succeeded &&= match.status === "success";
  }

  return { language, notFound, indexable: succeeded && !notFound && hasIndexablePageIdentity(leaf) };
};
