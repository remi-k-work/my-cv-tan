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

export type RouteMatchState = {
  readonly language: SiteLanguage;
  readonly notFound: boolean;
} & ({ readonly indexable: true; readonly robots: typeof INDEXABLE_ROBOTS } | { readonly indexable: false; readonly robots: typeof NOINDEX_FOLLOW });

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

  if (page.value.type !== "experience") return params.value?.slug === undefined;

  const loadedSlug = page.value.experience.slug;
  const requestedSlug = params.value?.slug;
  return loadedSlug.isWellFormed() && requestedSlug !== undefined && requestedSlug.isWellFormed() && loadedSlug === requestedSlug;
};

// Project one chain's language, 404 state, and fail-closed indexing directive
export const routeMatchState = (matches: MatchChain): RouteMatchState => {
  const language = Option.getOrUndefined(decodeRootLoaderData(matches[0]?.loaderData))?.language ?? FALLBACK_LANGUAGE;
  // A root-only chain has no Page leaf, even if malformed root data resembles Page content
  const leaf = matches.length > 1 ? matches[matches.length - 1] : undefined;
  let notFound = false;
  let succeeded = true;

  for (const match of matches) {
    notFound ||= match.status === "notFound" || match._notFound === true;
    succeeded &&= match.status === "success";
  }

  const indexing =
    succeeded && !notFound && hasIndexablePageIdentity(leaf)
      ? ({ indexable: true, robots: INDEXABLE_ROBOTS } as const)
      : ({ indexable: false, robots: NOINDEX_FOLLOW } as const);
  return { language, notFound, ...indexing };
};
