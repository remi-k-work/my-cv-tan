// types
import type { SiteLanguage } from "@/domain/language";

// constants
import { CONTENT_SIGNAL, INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/constants";
import { AI_INDEX_LINK_HEADER } from "@/domain/links";

export const BASE_HEADERS = { "Content-Signal": CONTENT_SIGNAL, "X-Content-Type-Options": "nosniff" } as const;
export const CACHEABLE_HEADERS = { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } as const;
export const NOINDEX_HEADERS = { "X-Robots-Tag": NOINDEX_FOLLOW } as const;
export const UNAVAILABLE_HEADERS = { "Cache-Control": "no-store", "Retry-After": "300", ...NOINDEX_HEADERS } as const;

// Base response headers for rendered HTML documents; error routes override the indexing policy
export const negotiatedHtmlHeaders = (language: SiteLanguage, robots: typeof INDEXABLE_ROBOTS | typeof NOINDEX_FOLLOW) =>
  ({
    ...BASE_HEADERS,
    Link: AI_INDEX_LINK_HEADER,
    "Cache-Control": "private, no-cache",
    "X-Robots-Tag": robots,
    "Content-Language": language,
    Vary: "Cookie, Accept-Language",
  }) as const;
