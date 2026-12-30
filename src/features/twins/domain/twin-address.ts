// services, features, and other libraries
import { Option, Predicate, Schema, String, pipe } from "effect";
import { ExperienceSlug } from "@/features/experience/domain/models";

const decodeUrlOption = Schema.decodeOption(Schema.URLFromString);
const decodeSegment = Option.liftThrowable(decodeURIComponent);
const isExperienceSlug = Schema.is(ExperienceSlug);

// Request decoding belongs to the Twin boundary; page heads only need the shared address constructor
export const slugFromTwinUrl = (url: string) =>
  pipe(
    decodeUrlOption(url),
    Option.map(({ pathname }) => pipe(pathname, String.slice(1))),
    // A Twin lives at a single top-level segment: a nested path is not a Twin route
    Option.filter(Predicate.and(Predicate.not(String.includes("/")), String.endsWith(".md"))),
    Option.map(String.slice(0, -String.length(".md"))),
    // Decode the inverse of experiencePageAddress's path codec, then reject names no Experience can publish
    Option.flatMap(decodeSegment),
    Option.filter(isExperienceSlug)
  );
