// services, features, and other libraries
import { Array, Option, String, pipe } from "effect";

// constants
import { HOME_PATH, STATIC_PAGE_PATHS } from "./page-paths";

// The directional labels a navigation carries, applied as View Transition types
type NavigationTransitionType = "nav-forward" | "nav-back";

// Only the address facts the resolver needs, so it stays independent of the router and the DOM
interface NavigationTransition {
  readonly fromLocation?: { readonly pathname: string };
  readonly toLocation: { readonly pathname: string };
}

const isOverview = (pathname: string) => pathname === HOME_PATH;
const isStaticPage = (pathname: string) => Array.some(STATIC_PAGE_PATHS, (path) => path === pathname);

// Legacy /exp and /exp/* URLs redirect to the overview; sliding them would imply a depth they no longer have
const isLegacyExperienceAddress = (pathname: string) => pathname === "/exp" || String.startsWith(pathname, "/exp/");

// Direction is a pure function of Page addresses, which are language-invariant
export const navigationTransitionTypes = ({ fromLocation, toLocation }: NavigationTransition): NavigationTransitionType[] => {
  const to = toLocation.pathname;

  return pipe(
    fromLocation,
    Option.fromNullishOr,
    Option.map(({ pathname }) => pathname),
    Option.match({
      onNone: () => [],
      onSome: (from) => {
        if (from === to) return [];
        if (isLegacyExperienceAddress(from)) return [];
        if (isOverview(from) && !isStaticPage(to)) return ["nav-forward"];
        if (isOverview(to) && !isStaticPage(from)) return ["nav-back"];
        return [];
      },
    })
  );
};
