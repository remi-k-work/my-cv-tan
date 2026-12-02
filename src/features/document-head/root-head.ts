// services, features, and other libraries
import { Array } from "effect";
import { notFoundHead } from "./error-head";
import { isNotFoundMatch } from "./helpers";

// types
import type { Localizer } from "@/domain/models";
import type { MatchChain, PageHead } from "./models";

// constants
import { ROOT_HEAD, SHELL_META } from "./constants";

const notFoundRootHead = (localizer: Localizer): PageHead => {
  const fallback = notFoundHead(localizer);

  return { meta: [...SHELL_META, ...fallback.meta], links: [...ROOT_HEAD.links, ...fallback.links], scripts: fallback.scripts };
};

// Builds the root head elements, handling root-level not-found fallbacks if matched
export const rootHead = (matches: MatchChain, localizer: Localizer): PageHead => {
  if (Array.some(matches, isNotFoundMatch)) return notFoundRootHead(localizer);

  // Each document gets its own meta and link arrays
  return { ...ROOT_HEAD, meta: [...ROOT_HEAD.meta], links: [...ROOT_HEAD.links] };
};
