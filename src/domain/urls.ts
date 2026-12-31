// services, features, and other libraries
import { Array, Option, Schema, String, pipe } from "effect";

// constants
import { SITE_URL } from "./site";

const HttpUrl = Schema.URLFromString.check(Schema.makeFilter((url) => url.protocol === "http:" || url.protocol === "https:"));
const decodeHttpUrlOption = Schema.decodeOption(HttpUrl);

// Validates that a string is a valid HTTP(S) URL
export const httpUrlOption = (value: string) =>
  pipe(
    decodeHttpUrlOption(value),
    Option.map((url) => url.href)
  );

// Filters optional authored links so only valid HTTP(S) links are published
export const validatedHref = (value: string | undefined) => pipe(Option.fromNullishOr(value), Option.flatMap(httpUrlOption));

// Authored paths contain raw segments; encode each segment without encoding the slashes that separate them
// Parentheses are escaped too so the same published URL is safe inside a Markdown link destination
export const encodeUrlSegment = (segment: string) =>
  pipe(encodeURIComponent(String.toWellFormed(segment)), String.replaceAll("(", "%28"), String.replaceAll(")", "%29"));
export const encodeUrlPath = (path: string) => pipe(path, String.split("/"), Array.map(encodeUrlSegment), Array.join("/"));

export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;
