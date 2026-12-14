// services, features, and other libraries
import { Effect } from "effect";
import { canonicalLink } from "@/domain/links";
import { joinLinkHeader } from "./link-header";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { EncodedMachineDocument } from "./machine-document-cache";

// A served Twin names the page it describes (its canonical) and its own published location
// every other served document is a Discovery document that only has a location
interface ServedDocument extends EncodedMachineDocument {
  readonly outcome: "ok";
  readonly contentLocation: string;
}

export interface ServedTwin extends ServedDocument {
  readonly kind: "twin";
  readonly canonical: string;
}

interface ServedDiscoveryDocument extends ServedDocument {
  readonly kind: "aiIndex" | "robots" | "sitemap";
}

export type ServedMachineDocument = ServedTwin | ServedDiscoveryDocument;
export type MachineDocumentResponder = (request: Request) => Response;

// A Twin can 404 (an unknown slug); Discovery documents and Twins share the 503 Unavailable fallback
export interface UnavailableDocument {
  readonly kind: "twin" | "aiIndex" | "sitemap";
  readonly outcome: "unavailable";
  readonly body: string;
  readonly contentLocation: string;
}

interface NotFoundDocument {
  readonly kind: "twin";
  readonly outcome: "notFound";
  readonly body: string;
  readonly contentLocation?: string;
}

// The one Machine document vocabulary: a kind carries only the outcomes it can actually produce
export type MachineDocument = ServedTwin | ServedDiscoveryDocument | UnavailableDocument | NotFoundDocument;

// constants
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { AI_INDEX_LINK, MARKDOWN_MEDIA_TYPE } from "@/domain/links";
import { AI_INDEX_LINK_HEADER, BASE_HEADERS, NOINDEX_HEADERS, NO_STORE_HEADERS, UNAVAILABLE_HEADERS } from "./headers";

const CACHEABLE_HEADERS = { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } as const;

const CONTENT_TYPES: Readonly<Record<MachineDocument["kind"], string>> = {
  twin: `${MARKDOWN_MEDIA_TYPE}; charset=utf-8`,
  aiIndex: `${MARKDOWN_MEDIA_TYPE}; charset=utf-8`,
  robots: "text/plain; charset=utf-8",
  sitemap: "application/xml; charset=utf-8",
};
const STATUSES = { ok: 200, notFound: 404, unavailable: 503 } as const;

const ifNoneMatch = (request: Request, etag: string) =>
  request.headers
    .get("If-None-Match")
    ?.split(",")
    .some((candidate) => {
      const value = candidate.trim();
      return value === "*" || value.replace(/^W\//, "") === etag;
    }) === true;

// The one response envelope for Machine documents: the caller names the document, and the envelope follows from its kind and outcome
// Immutable headers are prepared with the cached document; every request still receives a fresh Response
export const machineDocumentResponse = (document: MachineDocument): MachineDocumentResponder => {
  // Discovery documents advertise the AI index; the index never advertises itself; a served Twin names its canonical page first
  const link =
    document.kind === "aiIndex"
      ? undefined
      : document.kind === "twin" && document.outcome === "ok"
        ? joinLinkHeader([canonicalLink(document.canonical), AI_INDEX_LINK])
        : AI_INDEX_LINK_HEADER;

  // Only a served Twin is indexable; every fallback is no-store and noindex
  const outcomeHeaders =
    document.outcome === "unavailable"
      ? UNAVAILABLE_HEADERS
      : document.outcome === "notFound"
        ? NO_STORE_HEADERS
        : {
            ...CACHEABLE_HEADERS,
            "Content-Length": `${document.contentLength}`,
            ETag: document.etag,
            ...(document.kind === "twin" ? { "X-Robots-Tag": INDEXABLE_ROBOTS } : NOINDEX_HEADERS),
          };
  const headers = {
    ...BASE_HEADERS,
    "Content-Type": CONTENT_TYPES[document.kind],
    // Markdown is authored English prose; robots.txt and sitemap.xml contain language-neutral protocol data
    ...(document.kind === "twin" || document.kind === "aiIndex" ? { "Content-Language": SOURCE_LANGUAGE } : {}),
    ...outcomeHeaders,
    ...(link === undefined ? {} : { Link: link }),
    ...(document.contentLocation ? { "Content-Location": document.contentLocation } : {}),
  };

  // Conditional and HEAD responses are selected before the cached body is read or attached to a Response
  return (request) => {
    const head = request.method === "HEAD";
    const notModified = (request.method === "GET" || head) && document.outcome === "ok" && ifNoneMatch(request, document.etag);

    return new Response(head || notModified ? null : document.body, {
      status: notModified ? 304 : STATUSES[document.outcome],
      headers,
    });
  };
};

// Response construction stays lazy so concurrent requests never share a Response body
export const recoverUnavailableDocument =
  (fallback: UnavailableDocument, request: Request) =>
  <R>(document: Effect.Effect<Response, RequiredDataError, R>): Effect.Effect<Response, never, R> =>
    document.pipe(
      Effect.catchTag("RequiredDataError", (error) =>
        Effect.logError(`[${fallback.contentLocation}]: ${error.message}`).pipe(Effect.as(machineDocumentResponse(fallback)(request)))
      )
    );
