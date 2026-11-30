// The error heads: the empty head a stale leaf suppresses to, and the noindex documents a not-found
// (404) or temporarily unavailable (503) page publishes. They carry no JSON-LD — structured data
// describes content visible to readers, and a failure document is noindex and has none.

// services, features, and other libraries
import { absoluteUrl } from "@/domain/urls";
import { canonicalLink } from "@/domain/links";

// types
import type { LinkTag } from "@/domain/links";
import type { Translation } from "@/domain/models";
import type { PageHead } from "./models";

// constants
import { NOINDEX_FOLLOW } from "@/lib/http";
import { BRANDED_TITLE, NOT_FOUND_COPY, UNAVAILABLE_COPY } from "@/domain/site";

// A fresh empty head per call keeps callers from sharing (and mutating) one module-level object
export const emptyHead = (): PageHead => ({ meta: [], links: [], scripts: [] });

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
export const unavailableHead = (pagePath: string, translation: Translation): PageHead => {
  const { translate } = translation;

  return errorHead(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), [canonicalLink(absoluteUrl(pagePath))]);
};

// A not-found (404) document with no route to name: it publishes no canonical
export const notFoundHead = (translation: Translation): PageHead => {
  const { translate } = translation;

  return errorHead(translate(NOT_FOUND_COPY.title), translate(NOT_FOUND_COPY.description), []);
};
