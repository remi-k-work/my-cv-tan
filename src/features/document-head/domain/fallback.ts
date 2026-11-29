// The error heads: a noindex document for a not-found (404) or temporarily unavailable (503) page
// They publish no JSON-LD — structured data describes content visible to readers, and a failure
// document is noindex and has none

// services, features, and other libraries
import { translateFor } from "@/lib/gt-translations";
import { absoluteUrl } from "@/domain/urls";
import { canonicalLink } from "@/domain/links";

// types
import type { PreferredLanguage } from "@/domain/models";
import type { LinkTag } from "@/domain/links";
import type { PageHead } from "./models";

// constants
import { DEFAULT_LANGUAGE } from "@/domain/constants";
import { NOINDEX_FOLLOW } from "@/domain/http";
import { BRANDED_TITLE, NOT_FOUND_COPY, UNAVAILABLE_COPY } from "@/domain/site";

// The shared noindex envelope both error states publish; they differ only in their localized copy
// and in whether they name a route; each state is its own named constructor so the compiler forces
// the distinction: the not-found head cannot be handed a path, and the unavailable head cannot omit
// one — a mistake the single `pagePath: string | undefined` parameter used to allow
const errorHead = (title: string, description: string, links: Array<LinkTag>): PageHead => ({
  meta: [{ title: BRANDED_TITLE(title) }, { name: "robots", content: NOINDEX_FOLLOW }, { name: "description", content: description }],
  links,
  scripts: [],
});

// A data-unavailable (503) document for a route that is still named: it keeps that route's canonical
export const unavailableHead = (pagePath: string, preferredLanguage: PreferredLanguage = DEFAULT_LANGUAGE): PageHead => {
  const localize = translateFor(preferredLanguage);

  return errorHead(localize(UNAVAILABLE_COPY.title), localize(UNAVAILABLE_COPY.description), [canonicalLink(absoluteUrl(pagePath))]);
};

// A not-found (404) document with no route to name: it publishes no canonical
export const notFoundHead = (preferredLanguage: PreferredLanguage = DEFAULT_LANGUAGE): PageHead => {
  const localize = translateFor(preferredLanguage);

  return errorHead(localize(NOT_FOUND_COPY.title), localize(NOT_FOUND_COPY.description), []);
};
