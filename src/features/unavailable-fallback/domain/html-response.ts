// services, features, and other libraries
import { Option, String, pipe } from "effect";
import { Headers } from "effect/http";

// constants
import { NO_STORE_HEADERS } from "@/lib/http/headers";

// Unavailable responses are non-cacheable, no-index, and ask clients to retry later
export const UNAVAILABLE_HEADERS = { ...NO_STORE_HEADERS, "Retry-After": "300" } as const;

// Checks whether a Response carries an HTML content type
export const isHtmlResponse = (response: Response): boolean =>
  pipe(
    Option.fromNullishOr(response.headers.get("content-type")),
    Option.map(String.includes("text/html")),
    Option.getOrElse(() => false)
  );

// Applies the Unavailable envelope only to HTML responses while preserving the body and existing headers
export const unavailableHtmlResponse = (response: Response): Response =>
  isHtmlResponse(response)
    ? new Response(response.body, {
        status: 503,
        statusText: "Service Unavailable",
        headers: Headers.setAll(Headers.fromInput(response.headers), UNAVAILABLE_HEADERS),
      })
    : response;
