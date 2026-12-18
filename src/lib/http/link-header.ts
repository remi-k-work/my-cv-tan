// services, features, and other libraries
import { Array, Option, String, pipe } from "effect";

// types
import type { LinkTag } from "@/domain/links";

const quoteParam = String.replaceAll(/["\\]/g, "\\$&");
const parameter = (key: string, value: string | undefined) =>
  pipe(
    Option.fromNullishOr(value),
    Option.map((value) => `${key}="${quoteParam(value)}"`)
  );

// Serializes one link tag in RFC 8288 parameter order: rel, type, title
const linkHeader = ({ href, rel, type, title }: LinkTag) =>
  pipe(
    [parameter("rel", rel), parameter("type", type), parameter("title", title)],
    Array.getSomes,
    Array.join("; "),
    (parameters) => `<${href}>; ${parameters}`
  );

export const joinLinkHeader = (links: ReadonlyArray<LinkTag>) => pipe(links, Array.map(linkHeader), Array.join(", "));
