// The one HTTP module: the response directives, the header policy every surface shares, and the
// response envelopes HTML, Markdown and the discovery documents are framed in. Feature services
// decide what a document says; this module decides how it travels on the wire.

// services, features, and other libraries
import { Array, Match, Option, Record, String, pipe } from "effect";
import { aiDiscoveryLinkHeader, canonicalLink, joinLinkHeader, AI_DISCOVERY_LINK_HEADER, AI_DISCOVERY_LINKS } from "@/domain/links";

// types
import type { PreferredLanguage } from "@/domain/language";

// constants
import { CONTENT_SIGNAL, SITEMAP_INDEX } from "@/domain/public-documents";
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { absoluteUrl } from "@/domain/urls";

// Response directives
// Locale- and cookie-negotiated HTML must revalidate privately instead of relying on heuristic shared caching
export const NO_STORE = "no-store";
export const NEGOTIATED_DOCUMENT_CACHE = "private, no-cache";
export const NOINDEX_FOLLOW = "noindex, follow";

// How long a crawler should wait before retrying a temporarily unavailable resource; a failure is
// never cached, so a retry is the only way a fetcher can recover; naming a short delay keeps it from
// hammering the origin while still returning promptly if the data-layer outage was momentary
export const RETRY_AFTER = "300";

// Robots directive permitting full snippets and large previews for indexable pages
export const INDEXABLE_ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";

// Header policy
// Localized HTML varies on these request inputs; fixed English source documents emit no Vary header
const NEGOTIATION_VARY_TOKENS = ["Cookie", "Accept-Language"] as const;

const BASE_HEADERS = { "Content-Signal": CONTENT_SIGNAL, "X-Content-Type-Options": "nosniff" } as const;
const SHARED_HEADERS = { ...BASE_HEADERS, Link: AI_DISCOVERY_LINK_HEADER } as const;

export const CACHEABLE_HEADERS = { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } as const;

const NOINDEX_HEADERS = { "X-Robots-Tag": NOINDEX_FOLLOW } as const;
const CACHEABLE_NOINDEX_HEADERS = { ...CACHEABLE_HEADERS, ...NOINDEX_HEADERS } as const;
export const UNAVAILABLE_HEADERS = { "Cache-Control": NO_STORE, ...NOINDEX_HEADERS } as const;
export const SERVICE_UNAVAILABLE_HEADERS = { ...UNAVAILABLE_HEADERS, "Retry-After": RETRY_AFTER } as const;

const TXT_HEADERS = { ...BASE_HEADERS, "Content-Type": "text/plain; charset=utf-8", "Content-Language": DEFAULT_LANGUAGE } as const;
const SITEMAP_HEADERS = { ...SHARED_HEADERS, "Content-Type": "application/xml; charset=utf-8", "Content-Language": DEFAULT_LANGUAGE } as const;
const SITEMAP_UNAVAILABLE_XML = '<?xml version="1.0" encoding="UTF-8"?><error>Sitemap is temporarily unavailable.</error>';

// Omits empty or absent optional headers rather than emitting blank header values on the wire
const optionalHeader = (name: string, value: string | undefined): Readonly<Record<string, string>> =>
  pipe(
    Option.fromUndefinedOr(value),
    Option.filter(String.isNonEmpty),
    Option.match({
      onNone: Record.empty<string, string>,
      onSome: (headerValue) => ({ [name]: headerValue }),
    })
  );

const txtHeaders = (contentLocation?: string) => ({ ...TXT_HEADERS, ...optionalHeader("Link", aiDiscoveryLinkHeader(contentLocation)) });

// Base response headers for rendered HTML documents; error routes override the indexing policy
export const documentHeaders = (preferredLanguage: PreferredLanguage, robots: string = INDEXABLE_ROBOTS) =>
  ({
    ...SHARED_HEADERS,
    "Cache-Control": NEGOTIATED_DOCUMENT_CACHE,
    "X-Robots-Tag": robots,
    "Content-Language": preferredLanguage,
    Vary: Array.join(NEGOTIATION_VARY_TOKENS, ", "),
  }) as const;

// Cache policy belongs to each response's success/failure envelope, not this shared base
export const SOURCE_DOCUMENT_HEADERS = {
  ...SHARED_HEADERS,
  "X-Robots-Tag": INDEXABLE_ROBOTS,
  "Content-Language": DEFAULT_LANGUAGE,
} as const;

export const locationHeader = (contentLocation?: string): Readonly<Record<string, string>> => optionalHeader("Content-Location", contentLocation);

// Response envelopes
export const responseEnvelope = (status: 200 | 404 | 503, body: string, headers: Readonly<Record<string, string>>) => new Response(body, { status, headers });
const txtEnvelope = (status: 200 | 503, body: string, policyHeaders: Readonly<Record<string, string>>, contentLocation?: string) =>
  responseEnvelope(status, body, { ...txtHeaders(contentLocation), ...policyHeaders, ...locationHeader(contentLocation) });
const sitemapEnvelope = (status: 200 | 503, xml: string, policyHeaders: Readonly<Record<string, string>>) =>
  responseEnvelope(status, xml, { ...SITEMAP_HEADERS, ...policyHeaders, ...locationHeader(SITEMAP_INDEX.url) });

export const txtResponse = (body: string, contentLocation?: string) => txtEnvelope(200, body, CACHEABLE_NOINDEX_HEADERS, contentLocation);
export const txtUnavailableResponse = (body: string, contentLocation?: string) => txtEnvelope(503, body, SERVICE_UNAVAILABLE_HEADERS, contentLocation);
export const sitemapResponse = (xml: string) => sitemapEnvelope(200, xml, CACHEABLE_NOINDEX_HEADERS);
export const sitemapUnavailableResponse = () => sitemapEnvelope(503, SITEMAP_UNAVAILABLE_XML, SERVICE_UNAVAILABLE_HEADERS);

// Markdown twins are fixed English source documents, whatever language the visitor prefers
const MD_CONTENT_TYPE = "text/markdown; charset=utf-8";

const markdownHeaders = (links: string) => ({
  ...SOURCE_DOCUMENT_HEADERS,
  "Content-Type": MD_CONTENT_TYPE,
  Link: links,
});

const markdownLinks = (canonical: string) => joinLinkHeader([canonicalLink(canonical), ...AI_DISCOVERY_LINKS]);

export const mdResponse = (input: { readonly body: string; readonly canonical: string; readonly markdownPath: string }) =>
  responseEnvelope(200, input.body, {
    ...markdownHeaders(markdownLinks(input.canonical)),
    ...CACHEABLE_HEADERS,
    ...locationHeader(absoluteUrl(input.markdownPath)),
  });

const failureStatusHeaders = (status: 404 | 503) =>
  Match.value(status).pipe(
    Match.when(503, () => SERVICE_UNAVAILABLE_HEADERS),
    Match.when(404, () => UNAVAILABLE_HEADERS),
    Match.exhaustive
  );

const mdFailureResponse = (body: string, status: 404 | 503, contentLocation?: string) =>
  responseEnvelope(status, body, {
    ...markdownHeaders(AI_DISCOVERY_LINK_HEADER),
    ...failureStatusHeaders(status),
    ...locationHeader(contentLocation),
  });

const markdownLocation = (markdownPath: Option.Option<string>) => pipe(markdownPath, Option.map(absoluteUrl), Option.getOrUndefined);

export const mdNotFoundResponse = (body: string, markdownPath: Option.Option<string>) => mdFailureResponse(body, 404, markdownLocation(markdownPath));

// A retryable error still names the source document the crawler requested
export const mdUnavailableResponse = (body: string, markdownPath: Option.Option<string>) => mdFailureResponse(body, 503, markdownLocation(markdownPath));
