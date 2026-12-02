// services, features, and other libraries
import { emptyHead, unavailableHead } from "./error-head";
import { isIndexableMatchChain, isNotFoundMatch } from "./helpers";

// types
import type { Localizer } from "@/domain/models";
import type { MatchChain, PageHead, RouteHeadSpec, RouteStatus } from "./models";

const hasNotFound = (matchStatus: RouteStatus, matches: MatchChain): boolean => matchStatus === "notFound" || matches.some(isNotFoundMatch);

// Builds route head metadata, suppressing stale data on errors and delegating 404s to root
export const routeHead = <TData>({ loaderData, matches, matchStatus, fallbackPath, build }: RouteHeadSpec<TData>, localizer: Localizer): PageHead => {
  if (hasNotFound(matchStatus, matches)) return emptyHead();
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(fallbackPath, localizer);

  return build(loaderData, localizer);
};
