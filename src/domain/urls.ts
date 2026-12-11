// services, features, and other libraries
import { Option, Schema, pipe } from "effect";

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

export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;
