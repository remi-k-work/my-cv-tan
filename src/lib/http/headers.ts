// services, features, and other libraries
import { joinLinkHeader } from "./link-header";

// types
import type { SiteLanguage } from "@/domain/language";

// constants
import { AI_INDEX_LINK } from "@/domain/links";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import type { RobotsDirective } from "@/domain/indexing";

export const BASE_HEADERS = { "X-Content-Type-Options": "nosniff" } as const;
export const CACHEABLE_HEADERS = { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } as const;
export const NOINDEX_HEADERS = { "X-Robots-Tag": NOINDEX_FOLLOW } as const;
export const UNAVAILABLE_HEADERS = { "Cache-Control": "no-store", "Retry-After": "300", ...NOINDEX_HEADERS } as const;

// One declaration feeds the HTML Link header and every Machine document response
export const AI_INDEX_LINK_HEADER = joinLinkHeader([AI_INDEX_LINK]);

// Base response headers for rendered HTML documents; error routes override the indexing policy
export const negotiatedHtmlHeaders = (language: SiteLanguage, robots: RobotsDirective) =>
  ({
    ...BASE_HEADERS,
    Link: AI_INDEX_LINK_HEADER,
    "Cache-Control": "private, no-cache",
    "X-Robots-Tag": robots,
    "Content-Language": language,
    Vary: "Cookie, Accept-Language",
  }) as const;
