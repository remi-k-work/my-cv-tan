// services, features, and other libraries
import { Option, Predicate, Schema, String, pipe } from "effect";

const decodeUrlOption = Schema.decodeOption(Schema.URLFromString);
const decodeSegment = Option.liftThrowable(decodeURIComponent);

// Rejects a decoded empty segment as well as a malformed escape, so a bare ".md" route cannot name an experience
const decodeExperienceSlug = (segment: string): Option.Option<string> => pipe(segment, decodeSegment, Option.filter(String.isNonEmpty));

// Request decoding belongs to the Twin boundary; page heads only need the shared address constructor
export const slugFromTwinUrl = (url: string) =>
  pipe(
    decodeUrlOption(url),
    Option.map(({ pathname }) => pipe(pathname, String.slice(1))),
    // A Twin lives at a single top-level segment: a nested path is not a Twin route
    Option.filter(Predicate.and(Predicate.not(String.includes("/")), String.endsWith(".md"))),
    Option.map(String.slice(0, -".md".length)),
    // This is the inverse of experiencePageAddress's path codec
    Option.flatMap(decodeExperienceSlug)
  );
