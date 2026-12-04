// services, features, and other libraries
import { aiIndexLinkHeader, canonicalLink, joinLinkHeader } from "@/domain/links";

// types
import type { SiteLanguage } from "@/domain/language";

// A successful Twin must name both the page it describes and its own published location.
export type MachineDocument =
  | {
      readonly kind: "twin";
      readonly outcome: "ok";
      readonly body: string;
      readonly canonical: string;
      readonly contentLocation: string;
    }
  | {
      readonly kind: "twin";
      readonly outcome: "unavailable" | "notFound";
      readonly body: string;
      readonly contentLocation?: string;
    }
  | {
      readonly kind: "txt" | "xml";
      readonly outcome: "ok" | "unavailable";
      readonly body: string;
      readonly contentLocation: string;
    };

// constants
import { CONTENT_SIGNAL } from "@/domain/constants";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { AI_INDEX_LINK, AI_INDEX_LINK_HEADER } from "@/domain/links";

// Response directives
const NO_STORE = "no-store";
export const NEGOTIATED_HTML_CACHE = "private, no-cache";
export const NOINDEX_FOLLOW = "noindex, follow";
const RETRY_AFTER = "300";

export const INDEXABLE_ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";
export const CACHEABLE_HEADERS = { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } as const;

const BASE_HEADERS = { "Content-Signal": CONTENT_SIGNAL, "X-Content-Type-Options": "nosniff" } as const;
const NOINDEX_HEADERS = { "X-Robots-Tag": NOINDEX_FOLLOW } as const;
const NOT_FOUND_HEADERS = { "Cache-Control": NO_STORE, ...NOINDEX_HEADERS } as const;
export const UNAVAILABLE_HEADERS = { "Cache-Control": NO_STORE, "Retry-After": RETRY_AFTER, ...NOINDEX_HEADERS } as const;

// Omits empty or absent optional headers rather than emitting blank header values on the wire
const optionalHeader = (name: string, value: string | undefined): Readonly<Record<string, string>> => (value ? { [name]: value } : {});

// Base response headers for rendered HTML documents; error routes override the indexing policy
export const negotiatedHtmlHeaders = (language: SiteLanguage, robots: string = INDEXABLE_ROBOTS) =>
  ({
    ...BASE_HEADERS,
    Link: AI_INDEX_LINK_HEADER,
    "Cache-Control": NEGOTIATED_HTML_CACHE,
    "X-Robots-Tag": robots,
    "Content-Language": language,
    Vary: "Cookie, Accept-Language",
  }) as const;

const CONTENT_TYPES = { twin: "text/markdown; charset=utf-8", txt: "text/plain; charset=utf-8", xml: "application/xml; charset=utf-8" } as const;
const STATUSES = { ok: 200, notFound: 404, unavailable: 503 } as const;

// Discovery documents never link to themselves; in particular, llms.txt has no Link header
const machineDocumentLinks = (document: MachineDocument): Readonly<Record<string, string>> => {
  if (document.kind === "twin")
    return document.outcome === "ok" ? { Link: joinLinkHeader([canonicalLink(document.canonical), AI_INDEX_LINK]) } : { Link: AI_INDEX_LINK_HEADER };
  return optionalHeader("Link", aiIndexLinkHeader(document.contentLocation));
};

// Only successful Twins are indexable; every fallback is no-store and noindex
const machineDocumentOutcomeHeaders = ({ kind, outcome }: MachineDocument): Readonly<Record<string, string>> => {
  if (outcome === "unavailable") return UNAVAILABLE_HEADERS;
  if (outcome === "notFound") return NOT_FOUND_HEADERS;
  return kind === "twin" ? { "X-Robots-Tag": INDEXABLE_ROBOTS, ...CACHEABLE_HEADERS } : { ...CACHEABLE_HEADERS, ...NOINDEX_HEADERS };
};

// The one response envelope for Machine documents: the caller names the document, and the envelope follows from its kind and outcome
export const machineDocumentResponse = (document: MachineDocument) =>
  new Response(document.body, {
    status: STATUSES[document.outcome],
    headers: {
      ...BASE_HEADERS,
      "Content-Type": CONTENT_TYPES[document.kind],
      "Content-Language": SOURCE_LANGUAGE,
      ...machineDocumentLinks(document),
      ...machineDocumentOutcomeHeaders(document),
      ...optionalHeader("Content-Location", document.contentLocation),
    },
  });
