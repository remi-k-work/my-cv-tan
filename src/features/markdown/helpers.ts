// services, features, and other libraries
import { Array, Option, Predicate, Record, String, pipe } from "effect";
import { decodeExperienceSlug, decodeUrlOption } from "@/domain/urls";

// Extracts the experience slug from a Twin pathname (e.g., /my-experience.md -> "my-experience")
export const slugFromMdPathname = (url: string) =>
  pipe(
    decodeUrlOption(url),
    Option.map(({ pathname }) => pipe(pathname, String.slice(1))),
    // A Twin lives at a single top-level segment: a nested path is not a Twin route
    Option.filter(Predicate.and(Predicate.not(String.includes("/")), String.endsWith(".md"))),
    Option.map(String.slice(0, -".md".length)),
    // The shared codec is the exact inverse of experiencePath, so encoded slugs round-trip
    Option.flatMap(decodeExperienceSlug)
  );

// Names the failing document in a log line without trusting the URL to parse
export const documentName = (url: string) =>
  Option.match(decodeUrlOption(url), {
    onNone: () => url,
    onSome: ({ pathname }) => pathname,
  });

// Optional frontmatter stays absent instead of publishing empty values or fabricated resources
export const optionalFacts = (fields: ReadonlyArray<readonly [string, Option.Option<string>]>) =>
  pipe(
    fields,
    Array.map(([key, value]) => Option.map(value, (fact) => [key, fact] as const)),
    Array.getSomes,
    Record.fromEntries
  );
