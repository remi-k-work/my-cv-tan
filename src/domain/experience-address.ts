// services, features, and other libraries
import { Option, Predicate, Schema, String, pipe } from "effect";
import { pageAddress } from "./page-addresses";

// types
import type { PageAddress } from "./page-addresses";

const decodeUrlOption = Schema.decodeOption(Schema.URLFromString);

// encodeURIComponent leaves parentheses raw, which can otherwise terminate a Markdown link destination
const experiencePath = (slug: string) =>
  pipe(encodeURIComponent(slug.toWellFormed()), String.replaceAll("(", "%28"), String.replaceAll(")", "%29"), (segment) => `/${segment}`);

// The Experience family's address seam: every Surface shares this path codec and URL pairing
export const experiencePageAddress = (slug: string): PageAddress => {
  const path = experiencePath(slug);
  return pageAddress(path, `${path}.md`);
};

// Path encoding and its inverse live together so a change to one cannot silently break the other
const decodeSegment = Option.liftThrowable(decodeURIComponent);

// Rejects a decoded empty segment as well as a malformed escape, so a bare ".md" route cannot name an experience
const decodeExperienceSlug = (segment: string): Option.Option<string> => pipe(segment, decodeSegment, Option.filter(String.isNonEmpty));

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
