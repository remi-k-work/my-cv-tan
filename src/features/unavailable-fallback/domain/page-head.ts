// services, features, and other libraries
import { msg } from "gt-i18n";
import { canonicalLink } from "@/domain/links";
import { identityMeta } from "@/domain/page-head";

// types
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { PageHead } from "@/domain/page-head";

// constants
import { NOINDEX_FOLLOW } from "@/domain/indexing";

// The unavailable fallback copy belongs beside the Page head projection that publishes it
export const UNAVAILABLE_COPY = { title: msg("Page unavailable"), description: msg("This page is temporarily unavailable.") } as const;

// The unavailable Page head keeps the route's own canonical URL while suppressing indexing and structured data
export const unavailablePageHead = (localizer: Localizer, address: PageAddress): PageHead => ({
  meta: identityMeta(localizer.translate(UNAVAILABLE_COPY.title), localizer.translate(UNAVAILABLE_COPY.description), NOINDEX_FOLLOW),
  links: [canonicalLink(address.canonical)],
});
