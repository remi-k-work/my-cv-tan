// services, features, and other libraries
import { absoluteUrl } from "@/domain/urls";
import { canonicalLink } from "@/domain/links";
import { isIndexableMatchChain, isNotFoundMatch } from "./helpers";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { MatchChain, PageHead, RouteHeadSpec, RouteStatus } from "./models";

// constants
import { NOINDEX_FOLLOW } from "@/lib/http";
import { BRANDED_TITLE, NOT_FOUND_COPY, UNAVAILABLE_COPY } from "@/domain/site";
import { ROOT_HEAD, SHELL_META } from "./constants";

// A fresh empty head per call keeps callers from sharing (and mutating) one module-level object
export const emptyHead = (): PageHead => ({ meta: [], links: [], scripts: [] });

// The shared noindex envelope both error states publish
const errorHead = (title: string, description: string, links: Array<LinkTag>): PageHead => ({
  meta: [{ title: BRANDED_TITLE(title) }, { name: "robots", content: NOINDEX_FOLLOW }, { name: "description", content: description }],
  links,
  scripts: [],
});

// An Unavailable fallback (503) for a route that is still named: it keeps that route's canonical
export const unavailableHead = (pagePath: string, localizer: Localizer): PageHead => {
  const { translate } = localizer;

  return errorHead(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), [canonicalLink(absoluteUrl(pagePath))]);
};

// A Not-found fallback (404) with no route to name: it publishes no canonical
export const notFoundHead = (localizer: Localizer): PageHead => {
  const { translate } = localizer;

  return errorHead(translate(NOT_FOUND_COPY.title), translate(NOT_FOUND_COPY.description), []);
};

// Builds the root head elements, handling root-level not-found fallbacks if matched
export const rootHead = (matches: MatchChain, localizer: Localizer): PageHead => {
  if (matches.some(isNotFoundMatch)) {
    const fallback = notFoundHead(localizer);
    return { meta: [...SHELL_META, ...fallback.meta], links: [...ROOT_HEAD.links, ...fallback.links], scripts: fallback.scripts };
  }

  // Each document gets its own meta and link arrays
  return { ...ROOT_HEAD, meta: [...ROOT_HEAD.meta], links: [...ROOT_HEAD.links] };
};

const hasNotFound = (matchStatus: RouteStatus, matches: MatchChain): boolean => matchStatus === "notFound" || matches.some(isNotFoundMatch);

// Builds route head metadata, suppressing stale data on errors and delegating 404s to root
export const routeHead = <TData>({ loaderData, matches, matchStatus, fallbackPath, build }: RouteHeadSpec<TData>, localizer: Localizer): PageHead => {
  if (hasNotFound(matchStatus, matches)) return emptyHead();
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(fallbackPath, localizer);

  return build(loaderData, localizer);
};
