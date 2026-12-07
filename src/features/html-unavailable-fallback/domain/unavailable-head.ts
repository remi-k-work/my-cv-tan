// services, features, and other libraries
import { canonicalLink } from "@/domain/links";
import { absoluteUrl } from "@/domain/urls";
import { identityMeta } from "@/features/document-head/domain/identity-meta";

// types
import type { Localizer } from "@/domain/models";
import type { PageHead } from "@/features/document-head/domain/models";

// constants
import { UNAVAILABLE_COPY } from "@/domain/site";

// An unavailable page retains its canonical; a not-found address has none to publish.
export const unavailableHead = (pagePath: string, { translate }: Localizer): PageHead => ({
  meta: identityMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description)),
  links: [canonicalLink(absoluteUrl(pagePath))],
});
