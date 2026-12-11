// services, features, and other libraries
import { Effect } from "effect";
import { canonicalLink, joinLinkHeader } from "@/domain/links";

// types
import type { RequiredDataError } from "@/domain/errors";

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
      readonly kind: "aiIndex" | "robots" | "sitemap";
      readonly outcome: "ok" | "unavailable";
      readonly body: string;
      readonly contentLocation: string;
    };

// constants
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { AI_INDEX_LINK, AI_INDEX_LINK_HEADER, MARKDOWN_MEDIA_TYPE } from "@/domain/links";
import { BASE_HEADERS, CACHEABLE_HEADERS, NOINDEX_HEADERS, UNAVAILABLE_HEADERS } from "./headers";

const NOT_FOUND_HEADERS = { "Cache-Control": "no-store", ...NOINDEX_HEADERS } as const;

const CONTENT_TYPES = {
  twin: `${MARKDOWN_MEDIA_TYPE}; charset=utf-8`,
  aiIndex: `${MARKDOWN_MEDIA_TYPE}; charset=utf-8`,
  robots: "text/plain; charset=utf-8",
  sitemap: "application/xml; charset=utf-8",
} as const;
const STATUSES = { ok: 200, notFound: 404, unavailable: 503 } as const;

// Discovery documents advertise the AI index; the index never advertises itself
const machineDocumentLinks = (document: MachineDocument): Readonly<Record<string, string>> => {
  if (document.kind === "aiIndex") return {};
  if (document.kind !== "twin") return { Link: AI_INDEX_LINK_HEADER };
  return document.outcome === "ok" ? { Link: joinLinkHeader([canonicalLink(document.canonical), AI_INDEX_LINK]) } : { Link: AI_INDEX_LINK_HEADER };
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
      ...(document.contentLocation ? { "Content-Location": document.contentLocation } : {}),
    },
  });

// Response construction stays lazy so concurrent requests never share a Response body
export const recoverUnavailableDocument =
  (fallback: MachineDocument & { readonly outcome: "unavailable"; readonly contentLocation: string }) =>
  <R>(document: Effect.Effect<Response, RequiredDataError, R>): Effect.Effect<Response, never, R> =>
    document.pipe(
      Effect.catchTag("RequiredDataError", (error) =>
        Effect.logError(`[${fallback.contentLocation}]: ${error.message}`).pipe(Effect.as(machineDocumentResponse(fallback)))
      )
    );
