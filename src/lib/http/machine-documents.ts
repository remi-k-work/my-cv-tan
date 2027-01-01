// services, features, and other libraries
import { Array, Match, Option, Predicate, Record, String, pipe } from "effect";
import { canonicalLink } from "@/domain/links";
import { joinLinkHeader } from "./link-header";

// types
interface EncodedMachineDocument {
  readonly body: Uint8Array<ArrayBuffer>;
  readonly etag: string;
}

// A served Twin names the page it describes (its canonical) and its own published location
// every other served document is a Discovery document that only has a location
export type MachineDocumentIdentity =
  | { readonly kind: "twin"; readonly canonical: string; readonly contentLocation: string }
  | { readonly kind: "aiIndex"; readonly contentLocation: string }
  | { readonly kind: "robots"; readonly contentLocation: string }
  | { readonly kind: "sitemap"; readonly contentLocation: string };

// robots.txt has no data dependency, so only these identities can publish an unavailable Machine document
export type DataBackedMachineDocumentIdentity = Exclude<MachineDocumentIdentity, { readonly kind: "robots" }>;

type ServedMachineDocument = MachineDocumentIdentity & EncodedMachineDocument & { readonly outcome: "ok" };
export type MachineDocumentResponder = (request: Request) => Response;

// A Twin can 404 (an unknown slug); Discovery documents and Twins share the 503 Unavailable fallback
export interface UnavailableDocument {
  readonly kind: "twin" | "aiIndex" | "sitemap";
  readonly outcome: "unavailable";
  readonly body: string;
  readonly contentLocation: string;
}

export interface NotFoundDocument {
  readonly kind: "twin";
  readonly outcome: "notFound";
  readonly body: string;
  readonly contentLocation?: string;
}

// The one Machine document vocabulary: a kind carries only the outcomes it can actually produce
export type MachineDocument = ServedMachineDocument | UnavailableDocument | NotFoundDocument;

// constants
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { AI_INDEX_LINK, MARKDOWN_MEDIA_TYPE } from "@/domain/links";
import { UNAVAILABLE_HEADERS } from "@/features/unavailable-fallback/domain/html-response";
import { AI_INDEX_LINK_HEADER, BASE_HEADERS, NOINDEX_HEADERS, NO_STORE_HEADERS } from "./headers";

const CACHEABLE_HEADERS = { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } as const;
export const TEXT_ENCODER = new TextEncoder();

const MARKDOWN_CONTENT_TYPE = `${MARKDOWN_MEDIA_TYPE}; charset=utf-8`;
const CONTENT_TYPES: Record.ReadonlyRecord<MachineDocument["kind"], string> = {
  twin: MARKDOWN_CONTENT_TYPE,
  aiIndex: MARKDOWN_CONTENT_TYPE,
  robots: "text/plain; charset=utf-8",
  sitemap: "application/xml; charset=utf-8",
};
const STATUSES = { ok: 200, notFound: 404, unavailable: 503 } as const;

// Entity tags may contain commas, so validate the whole list before extracting candidates
const ENTITY_TAG_LIST = /^[\s,]*(?:(?:W\/)?"[^"]*"\s*(?:,[\s,]*|$))*$/;
const ENTITY_TAG = /(?:W\/)?"[^"]*"/g;

// Most revalidations carry one validator; avoid parsing a list for the common exact matches
const headerValidatesEtag = (header: string, etag: string) => {
  if (header === "*" || header === etag || header === `W/${etag}`) return true;
  if (!ENTITY_TAG_LIST.test(header)) return false;

  return pipe(
    String.matchAll(header, ENTITY_TAG),
    Array.fromIterable,
    Array.some((candidate) => String.replace(candidate[0], /^W\//, "") === etag)
  );
};

const ifNoneMatch = (request: Request, etag: string) =>
  pipe(
    Option.fromNullishOr(request.headers.get("If-None-Match")),
    Option.map(String.trim),
    Option.exists((header) => headerValidatesEtag(header, etag))
  );

// The one response envelope for Machine documents: the caller names the document, and the envelope follows from its kind and outcome
// Immutable headers are prepared with the cached document; every request still receives a fresh Response
export const machineDocumentResponse = (document: MachineDocument): MachineDocumentResponder => {
  // Prepared responders own encoded bytes for successes and fallbacks alike; requests never repeat text encoding
  const { body: content } = document;
  const body = Predicate.isString(content) ? TEXT_ENCODER.encode(content) : content;
  const contentLength = `${body.byteLength}`;

  // Discovery documents advertise the AI index; the index never advertises itself; a served Twin names its canonical page first
  const link = pipe(
    Match.value(document),
    Match.discriminatorsExhaustive("kind")({
      aiIndex: () => Option.none<string>(),
      twin: (doc) => (doc.outcome === "ok" ? Option.some(joinLinkHeader([canonicalLink(doc.canonical), AI_INDEX_LINK])) : Option.some(AI_INDEX_LINK_HEADER)),
      robots: () => Option.some(AI_INDEX_LINK_HEADER),
      sitemap: () => Option.some(AI_INDEX_LINK_HEADER),
    })
  );

  // Fallbacks are no-store and noindex; protocol documents need no indexing directive, while the AI index stays out of search results
  const outcomeHeaders = pipe(
    Match.value(document),
    Match.discriminatorsExhaustive("outcome")({
      unavailable: () => UNAVAILABLE_HEADERS,
      notFound: () => NO_STORE_HEADERS,
      ok: (doc) => ({
        ...CACHEABLE_HEADERS,
        ETag: doc.etag,
        ...pipe(
          Match.value(doc.kind),
          Match.when("twin", () => ({ "X-Robots-Tag": INDEXABLE_ROBOTS })),
          Match.when("aiIndex", () => NOINDEX_HEADERS),
          Match.orElse(() => ({}))
        ),
      }),
    })
  );

  // Payload headers are absent from 304 responses; representation metadata and validators stay intact
  const metadataHeaders = {
    ...BASE_HEADERS,
    // Markdown is authored English prose; robots.txt and sitemap.xml contain language-neutral protocol data
    ...(document.kind === "twin" || document.kind === "aiIndex" ? { "Content-Language": SOURCE_LANGUAGE } : {}),
    ...outcomeHeaders,
    ...Option.match(link, { onNone: () => ({}), onSome: (l) => ({ Link: l }) }),
    ...Option.match(Option.fromNullishOr(document.contentLocation), {
      onNone: () => ({}),
      onSome: (cl) => ({ "Content-Location": cl }),
    }),
  };

  const payloadHeaders = { "Content-Type": CONTENT_TYPES[document.kind], "Content-Length": contentLength };
  const headers = { ...metadataHeaders, ...payloadHeaders };

  // Conditional and HEAD responses reuse the prepared body and fixed metadata without transferring a payload
  return (request) => {
    const head = request.method === "HEAD";
    const notModified = (request.method === "GET" || head) && document.outcome === "ok" && ifNoneMatch(request, document.etag);

    return new Response(head || notModified ? null : body, {
      status: notModified ? 304 : STATUSES[document.outcome],
      headers: notModified ? metadataHeaders : headers,
    });
  };
};
