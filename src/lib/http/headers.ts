// services, features, and other libraries
import { joinLinkHeader } from "./link-header";

// types
import type { SiteLanguage } from "@/domain/language";

// constants
import { AI_INDEX_LINK } from "@/domain/links";
import { CONTENT_SIGNAL } from "@/domain/crawl-policy";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/indexing";

// Every HTML and Machine response publishes the same content-reuse policy as robots.txt
export const BASE_HEADERS = { "Content-Signal": CONTENT_SIGNAL, "X-Content-Type-Options": "nosniff" } as const;
export const NOINDEX_HEADERS = { "X-Robots-Tag": NOINDEX_FOLLOW } as const;
export const NO_STORE_HEADERS = { "Cache-Control": "no-store", ...NOINDEX_HEADERS } as const;
export const UNAVAILABLE_HEADERS = { ...NO_STORE_HEADERS, "Retry-After": "300" } as const;

// One declaration feeds the HTML Link header and every Machine document response
export const AI_INDEX_LINK_HEADER = joinLinkHeader([AI_INDEX_LINK]);

// Base response headers for rendered HTML documents; the route owns indexability and this seam owns its crawler directive
export const negotiatedHtmlHeaders = (language: SiteLanguage, indexable: boolean) =>
  ({
    ...BASE_HEADERS,
    Link: AI_INDEX_LINK_HEADER,
    "Cache-Control": "private, no-cache",
    "X-Robots-Tag": indexable ? INDEXABLE_ROBOTS : NOINDEX_FOLLOW,
    "Content-Language": language,
    Vary: "Cookie, Accept-Language",
  }) as const;
