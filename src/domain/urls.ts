// services, features, and other libraries
import { Option, Predicate, Schema, String, pipe } from "effect";

// constants
import { SITE_URL } from "./site";

// `decodeOption` rather than `decodeUnknownOption`: every caller hands this a URL string, so the
// narrower input type makes a non-string a compile error instead of a runtime None
export const decodeUrlOption = Schema.decodeOption(Schema.URLFromString);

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

export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;

// Percent-encodes parentheses which encodeURIComponent leaves raw
const encodeParens = (value: string) => pipe(value, String.replaceAll("(", "%28"), String.replaceAll(")", "%29"));

// Percent-encodes parentheses and whitespace for Markdown link destinations
export const encodeDestination = (value: string) => pipe(encodeParens(value), String.replaceAll(/\s/g, "%20"));

// Path encoding and its inverse live together so a change to one cannot silently break the other
const decodeSegment = Option.liftThrowable(decodeURIComponent);

// Rejects a decoded empty segment as well as a malformed escape, so a bare ".md" route cannot name an experience
export const decodeExperienceSlug = (segment: string): Option.Option<string> => pipe(segment, decodeSegment, Option.filter(String.isNonEmpty));

export const experiencePath = (slug: string) => `/${encodeParens(encodeURIComponent(slug))}`;
export const experienceTwinPath = (slug: string) => `${experiencePath(slug)}.md`;

// Extracts the experience slug from a Twin URL (e.g. https://site.test/my-experience.md -> "my-experience")
export const slugFromTwinUrl = (url: string) =>
  pipe(
    decodeUrlOption(url),
    Option.map(({ pathname }) => pipe(pathname, String.slice(1))),
    // A Twin lives at a single top-level segment: a nested path is not a Twin route
    Option.filter(Predicate.and(Predicate.not(String.includes("/")), String.endsWith(".md"))),
    Option.map(String.slice(0, -".md".length)),
    // The shared codec is the exact inverse of experiencePath, so encoded slugs round-trip
    Option.flatMap(decodeExperienceSlug)
  );

// Names a URL by its pathname for a log line, without trusting the URL to parse
export const urlPathname = (url: string) => Option.getOrUndefined(decodeUrlOption(url))?.pathname ?? url;
