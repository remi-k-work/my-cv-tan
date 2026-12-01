// services, features, and other libraries
import { absoluteUrl } from "@/domain/urls";
import { canonicalLink } from "@/domain/links";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageHead } from "./models";

// constants
import { NOINDEX_FOLLOW } from "@/lib/http";
import { BRANDED_TITLE, NOT_FOUND_COPY, UNAVAILABLE_COPY } from "@/domain/site";

// A fresh empty head per call keeps callers from sharing (and mutating) one module-level object
export const emptyHead = (): PageHead => ({ meta: [], links: [], scripts: [] });

// The shared noindex envelope both error states publish
const errorHead = (title: string, description: string, links: Array<LinkTag>): PageHead => ({
  meta: [{ title: BRANDED_TITLE(title) }, { name: "robots", content: NOINDEX_FOLLOW }, { name: "description", content: description }],
  links,
  scripts: [],
});

// A data-unavailable (503) document for a route that is still named: it keeps that route's canonical
export const unavailableHead = (pagePath: string, translation: Localizer): PageHead => {
  const { translate } = translation;

  return errorHead(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), [canonicalLink(absoluteUrl(pagePath))]);
};

// A not-found (404) document with no route to name: it publishes no canonical
export const notFoundHead = (translation: Localizer): PageHead => {
  const { translate } = translation;

  return errorHead(translate(NOT_FOUND_COPY.title), translate(NOT_FOUND_COPY.description), []);
};
