// services, features, and other libraries
import { Option, Predicate, Record, String } from "effect";
import { aiIndexLinkHeader, canonicalLink, joinLinkHeader } from "@/domain/links";
import { absoluteUrl } from "@/domain/urls";

// types
import type { SiteLanguage } from "@/domain/language";

// constants
import { CONTENT_SIGNAL } from "@/domain/constants";
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { AI_INDEX_LINK_HEADER, AI_INDEX_LINKS, SITEMAP_INDEX } from "@/domain/links";

// Response directives
export const NO_STORE = "no-store";
export const NEGOTIATED_DOCUMENT_CACHE = "private, no-cache";
export const NOINDEX_FOLLOW = "noindex, follow";
export const RETRY_AFTER = "300";
export const INDEXABLE_ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";

export const CACHEABLE_HEADERS = { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } as const;

const BASE_HEADERS = { "Content-Signal": CONTENT_SIGNAL, "X-Content-Type-Options": "nosniff" } as const;
const NOINDEX_HEADERS = { "X-Robots-Tag": NOINDEX_FOLLOW } as const;
const NOT_FOUND_HEADERS = { "Cache-Control": NO_STORE, ...NOINDEX_HEADERS } as const;
const UNAVAILABLE_HEADERS = { "Cache-Control": NO_STORE, "Retry-After": RETRY_AFTER, ...NOINDEX_HEADERS } as const;

const SITEMAP_UNAVAILABLE_XML = '<?xml version="1.0" encoding="UTF-8"?><error>Sitemap is temporarily unavailable.</error>';

// Omits empty or absent optional headers rather than emitting blank header values on the wire
const optionalHeader = (name: string, value: string | undefined): Readonly<Record<string, string>> =>
  Predicate.isString(value) && String.isNonEmpty(value) ? { [name]: value } : Record.empty();

// Base response headers for rendered HTML documents; error routes override the indexing policy
export const documentHeaders = (language: SiteLanguage, robots: string = INDEXABLE_ROBOTS) =>
  ({
    ...BASE_HEADERS,
    Link: AI_INDEX_LINK_HEADER,
    "Cache-Control": NEGOTIATED_DOCUMENT_CACHE,
    "X-Robots-Tag": robots,
    "Content-Language": language,
    Vary: "Cookie, Accept-Language",
  }) as const;

const respond = (status: 200 | 404 | 503, body: string, headers: Readonly<Record<string, string>>, contentLocation?: string) =>
  new Response(body, { status, headers: { ...headers, ...optionalHeader("Content-Location", contentLocation) } });

// The vocabulary a caller names a machine-readable document with: its media family, and how the
// request turned out. Both reuse the domain's own words — a Twin, a Discovery document, and the
// glossary's unavailable and not-found fallbacks.
export type MachineDocumentKind = "twin" | "txt" | "xml";
export type MachineDocumentOutcome = "ok" | "unavailable" | "notFound";

// A served Twin names the canonical it describes and the location it answers at; a fallback Twin
// names the location only when it has one; a Discovery document names the location it answers at.
// Everything else — status, content type, English, no Vary, cache, indexing, Retry-After and the
// Link set — derives from kind × outcome here, so a surface can serve the wrong envelope only by
// naming the wrong document.
export type MachineDocumentRequest =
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
      readonly outcome: MachineDocumentOutcome;
      readonly body: string;
      readonly contentLocation?: string;
    };

const CONTENT_TYPES = {
  twin: "text/markdown; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml; charset=utf-8",
} as const;

const STATUSES = {
  ok: 200,
  notFound: 404,
  unavailable: 503,
} as const;

// A served Twin links its canonical alongside the AI index; every fallback Twin links the index
// alone. A Discovery document links the index minus itself — llms.txt links nothing at all,
// which optionalHeader drops rather than emitting a blank value.
const machineDocumentLinks = (document: MachineDocumentRequest): Readonly<Record<string, string>> => {
  if (document.kind === "twin") {
    return document.outcome === "ok" ? { Link: joinLinkHeader([canonicalLink(document.canonical), ...AI_INDEX_LINKS]) } : { Link: AI_INDEX_LINK_HEADER };
  }
  // The rule belongs to the whole discovery family, not one kind: whatever document this response
  // is, it never links itself
  return optionalHeader("Link", aiIndexLinkHeader(document.contentLocation));
};

// A served Twin is the only indexable machine document; the crawl catalogues are noindex by
// design, and every fallback is no-store with noindex. An unavailable document also says when to
// retry.
const machineDocumentOutcomeHeaders = ({ kind, outcome }: MachineDocumentRequest): Readonly<Record<string, string>> => {
  if (outcome === "unavailable") return UNAVAILABLE_HEADERS;
  if (outcome === "notFound") return NOT_FOUND_HEADERS;
  return kind === "twin" ? { "X-Robots-Tag": INDEXABLE_ROBOTS, ...CACHEABLE_HEADERS } : { ...CACHEABLE_HEADERS, ...NOINDEX_HEADERS };
};

// The one response envelope for machine-readable documents. Callers keep naming their documents
// per-kind (the constructors below) until the call sites migrate; nothing on the wire changes
// until ticket 04 deletes them.
export const machineDocument = (document: MachineDocumentRequest) =>
  respond(
    STATUSES[document.outcome],
    document.body,
    {
      ...BASE_HEADERS,
      "Content-Type": CONTENT_TYPES[document.kind],
      "Content-Language": DEFAULT_LANGUAGE,
      ...machineDocumentLinks(document),
      ...machineDocumentOutcomeHeaders(document),
    },
    document.contentLocation
  );

const txtHeaders = (contentLocation?: string) => ({
  ...BASE_HEADERS,
  "Content-Type": "text/plain; charset=utf-8",
  "Content-Language": DEFAULT_LANGUAGE,
  ...optionalHeader("Link", aiIndexLinkHeader(contentLocation)),
});

export const txtResponse = (body: string, contentLocation?: string) =>
  respond(200, body, { ...txtHeaders(contentLocation), ...CACHEABLE_HEADERS, ...NOINDEX_HEADERS }, contentLocation);

export const txtUnavailableResponse = (body: string, contentLocation?: string) =>
  respond(503, body, { ...txtHeaders(contentLocation), ...UNAVAILABLE_HEADERS }, contentLocation);

const SITEMAP_HEADERS = {
  ...BASE_HEADERS,
  Link: AI_INDEX_LINK_HEADER,
  "Content-Type": "application/xml; charset=utf-8",
  "Content-Language": DEFAULT_LANGUAGE,
} as const;

export const sitemapResponse = (xml: string) => respond(200, xml, { ...SITEMAP_HEADERS, ...CACHEABLE_HEADERS, ...NOINDEX_HEADERS }, SITEMAP_INDEX.url);

export const sitemapUnavailableResponse = () => respond(503, SITEMAP_UNAVAILABLE_XML, { ...SITEMAP_HEADERS, ...UNAVAILABLE_HEADERS }, SITEMAP_INDEX.url);

const markdownHeaders = (links: string) => ({
  ...BASE_HEADERS,
  "Content-Type": "text/markdown; charset=utf-8",
  "Content-Language": DEFAULT_LANGUAGE,
  Link: links,
});

export const mdResponse = ({ body, canonical, twinPath }: { readonly body: string; readonly canonical: string; readonly twinPath: string }) =>
  respond(
    200,
    body,
    {
      ...markdownHeaders(joinLinkHeader([canonicalLink(canonical), ...AI_INDEX_LINKS])),
      "X-Robots-Tag": INDEXABLE_ROBOTS,
      ...CACHEABLE_HEADERS,
    },
    absoluteUrl(twinPath)
  );

const mdFailureResponse = (body: string, status: 404 | 503, twinPath: Option.Option<string>) =>
  respond(
    status,
    body,
    {
      ...markdownHeaders(AI_INDEX_LINK_HEADER),
      ...(status === 503 ? UNAVAILABLE_HEADERS : NOT_FOUND_HEADERS),
    },
    Option.isSome(twinPath) ? absoluteUrl(twinPath.value) : undefined
  );

export const mdNotFoundResponse = (body: string, twinPath: Option.Option<string>) => mdFailureResponse(body, 404, twinPath);
export const mdUnavailableResponse = (body: string, twinPath: Option.Option<string>) => mdFailureResponse(body, 503, twinPath);
