// services, features, and other libraries
import { Duration, Effect, Exit } from "effect";
import { Digest } from "effect/crypto";
import { canonicalLink } from "@/domain/links";
import { joinLinkHeader } from "./link-header";

// types
import type { RequiredDataError } from "@/domain/errors";

// A served Twin names the page it describes (its canonical) and its own published location;
// every other served document is a Discovery document that only has a location
interface ServedTwin {
  readonly kind: "twin";
  readonly outcome: "ok";
  readonly body: string;
  readonly canonical: string;
  readonly contentLocation: string;
}

interface ServedDiscoveryDocument {
  readonly kind: "aiIndex" | "robots" | "sitemap";
  readonly outcome: "ok";
  readonly body: string;
  readonly contentLocation: string;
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

// The one response envelope for Machine documents: the caller names the document, and the envelope follows from its kind and outcome
export const machineDocumentResponse = (document: MachineDocument, etag?: string) =>
  new Response(document.body, {
    status: STATUSES[document.outcome],
    headers: {
      ...BASE_HEADERS,
      "Content-Type": CONTENT_TYPES[document.kind],
      "Content-Language": SOURCE_LANGUAGE,
      ...(etag === undefined ? {} : { ETag: etag }),
      ...machineDocumentLinks(document),
      ...machineDocumentOutcomeHeaders(document),
      ...(document.contentLocation ? { "Content-Location": document.contentLocation } : {}),
    },
  });

// Machine document bytes are request-invariant (ADR-0002), so build them once per runtime; a failed build retries.
export const cacheMachineDocumentBody = <A, E, R>(body: Effect.Effect<A, E, R>): Effect.Effect<Effect.Effect<A, E, R>> =>
  Effect.cachedWithTTL(body, (exit) => (Exit.isSuccess(exit) ? Duration.infinity : Duration.zero));

const TEXT_ENCODER = new TextEncoder();

// A request-invariant body carries the strong ETag of its own bytes, so a repeat request never re-reads or re-hashes it
export interface MachineDocumentText {
  readonly body: string;
  readonly etag: string;
}

export const machineDocumentText = (digest: Digest.Digest["Service"], body: string): Effect.Effect<MachineDocumentText> =>
  Effect.map(digest.digestHex(Digest.sha256, TEXT_ENCODER.encode(body)), (hash) => ({ body, etag: `"${hash}"` }));

export const cacheMachineDocumentText = <E, R>(
  digest: Digest.Digest["Service"],
  body: Effect.Effect<string, E, R>
): Effect.Effect<Effect.Effect<MachineDocumentText, E, R>> =>
  cacheMachineDocumentBody(body.pipe(Effect.flatMap((content) => machineDocumentText(digest, content))));

// Response construction stays lazy so concurrent requests never share a Response body
export const recoverUnavailableDocument =
  (fallback: UnavailableDocument) =>
  <R>(document: Effect.Effect<Response, RequiredDataError, R>): Effect.Effect<Response, never, R> =>
    document.pipe(
      Effect.catchTag("RequiredDataError", (error) =>
        Effect.logError(`[${fallback.contentLocation}]: ${error.message}`).pipe(Effect.as(machineDocumentResponse(fallback)))
      )
    );
