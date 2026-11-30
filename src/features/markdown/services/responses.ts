// services, features, and other libraries
import { Match, Option, pipe } from "effect";
import { locationHeader, responseEnvelope } from "@/lib/http-response";
import { absoluteUrl } from "@/domain/urls";
import { canonicalLink, joinLinkHeader } from "@/domain/links";

// constants
import { AI_DISCOVERY_LINK_HEADER, AI_DISCOVERY_LINKS } from "@/domain/links";
import { CACHEABLE_HEADERS, SERVICE_UNAVAILABLE_HEADERS, UNAVAILABLE_HEADERS } from "@/lib/http-response";
import { SOURCE_DOCUMENT_HEADERS } from "@/lib/http-response";

const MD_CONTENT_TYPE = "text/markdown; charset=utf-8";

const markdownHeaders = (links: string) => ({
  ...SOURCE_DOCUMENT_HEADERS,
  "Content-Type": MD_CONTENT_TYPE,
  Link: links,
});

const markdownLinks = (canonical: string) => joinLinkHeader([canonicalLink(canonical), ...AI_DISCOVERY_LINKS]);

// Every Markdown twin is a fixed English source document, whatever language the visitor prefers
export const mdResponse = (input: { readonly body: string; readonly canonical: string; readonly markdownPath: string }) =>
  responseEnvelope(200, input.body, {
    ...markdownHeaders(markdownLinks(input.canonical)),
    ...CACHEABLE_HEADERS,
    "Content-Location": absoluteUrl(input.markdownPath),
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
