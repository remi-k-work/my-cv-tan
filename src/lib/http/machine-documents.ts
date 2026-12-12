// services, features, and other libraries
import { Effect } from "effect";
import { canonicalLink } from "@/domain/links";
import { joinLinkHeader } from "./link-header";

// types
import type { RequiredDataError } from "@/domain/errors";

// A served Twin names the page it describes (its canonical) and its own published location;
// every other served document is a Discovery document that only has a location
interface ServedDocument {
  readonly outcome: "ok";
  readonly body: string | Uint8Array<ArrayBuffer>;
  readonly etag: string;
  readonly contentLocation: string;
}

interface ServedTwin extends ServedDocument {
  readonly kind: "twin";
  readonly canonical: string;
}

interface ServedDiscoveryDocument extends ServedDocument {
  readonly kind: "aiIndex" | "robots" | "sitemap";
}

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
import { AI_INDEX_LINK_HEADER, BASE_HEADERS, CACHEABLE_HEADERS, NOINDEX_HEADERS, UNAVAILABLE_HEADERS } from "./headers";

const NOT_FOUND_HEADERS = { "Cache-Control": "no-store", ...NOINDEX_HEADERS } as const;

const CONTENT_TYPES: Readonly<Record<MachineDocument["kind"], string>> = {
  twin: `${MARKDOWN_MEDIA_TYPE}; charset=utf-8`,
  aiIndex: `${MARKDOWN_MEDIA_TYPE}; charset=utf-8`,
  robots: "text/plain; charset=utf-8",
  sitemap: "application/xml; charset=utf-8",
};
const STATUSES = { ok: 200, notFound: 404, unavailable: 503 } as const;

// Discovery documents advertise the AI index; the index never advertises itself. A served Twin
// names its own canonical page first.
const machineDocumentLinks = (document: MachineDocument): Readonly<Record<string, string>> => {
  if (document.kind === "aiIndex") return {};

  const link =
    document.kind === "twin" && document.outcome === "ok" ? joinLinkHeader([canonicalLink(document.canonical), AI_INDEX_LINK]) : AI_INDEX_LINK_HEADER;

  return { Link: link };
};

// Only a served Twin is indexable; every fallback is no-store and noindex
const machineDocumentOutcomeHeaders = ({ kind, outcome }: MachineDocument): Readonly<Record<string, string>> => {
  if (outcome === "unavailable") return UNAVAILABLE_HEADERS;
  if (outcome === "notFound") return NOT_FOUND_HEADERS;

  return kind === "twin" ? { "X-Robots-Tag": INDEXABLE_ROBOTS, ...CACHEABLE_HEADERS } : { ...CACHEABLE_HEADERS, ...NOINDEX_HEADERS };
};

const ifNoneMatch = (request: Request, etag: string) =>
  request.headers
    .get("If-None-Match")
    ?.split(",")
    .some((candidate) => {
      const value = candidate.trim();
      return value === "*" || value.replace(/^W\//, "") === etag;
    }) === true;

// The one response envelope for Machine documents: the caller names the document, and the envelope follows from its kind and outcome.
// Conditional and HEAD responses are selected before the cached body is read or attached to a Response.
export const machineDocumentResponse = (document: MachineDocument, request: Request) => {
  const head = request.method === "HEAD";
  const conditional = request.method === "GET" || head;
  const notModified = conditional && document.outcome === "ok" && ifNoneMatch(request, document.etag);

  return new Response(head || notModified ? null : document.body, {
    status: notModified ? 304 : STATUSES[document.outcome],
    headers: {
      ...BASE_HEADERS,
      "Content-Type": CONTENT_TYPES[document.kind],
      "Content-Language": SOURCE_LANGUAGE,
      ...(document.outcome === "ok" ? { ETag: document.etag } : {}),
      ...machineDocumentLinks(document),
      ...machineDocumentOutcomeHeaders(document),
      ...(document.contentLocation ? { "Content-Location": document.contentLocation } : {}),
    },
  });
};

// Response construction stays lazy so concurrent requests never share a Response body
export const recoverUnavailableDocument =
  (fallback: UnavailableDocument, request: Request) =>
  <R>(document: Effect.Effect<Response, RequiredDataError, R>): Effect.Effect<Response, never, R> =>
    document.pipe(
      Effect.catchTag("RequiredDataError", (error) =>
        Effect.logError(`[${fallback.contentLocation}]: ${error.message}`).pipe(Effect.as(machineDocumentResponse(fallback, request)))
      )
    );
