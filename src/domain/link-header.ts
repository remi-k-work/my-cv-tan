// services, features, and other libraries
import { Array, Option, String, pipe } from "effect";

// types
export interface LinkTag {
  readonly rel: string;
  readonly href: string;
  readonly type?: string;
  readonly title?: string;
}

const quoteParam = String.replaceAll(/["\\]/g, "\\$&");
const linkParam = (key: string, value: string | undefined) =>
  Option.fromUndefinedOr(value).pipe(Option.map((parameter) => `${key}="${quoteParam(parameter)}"`));

// Serializes a link tag in RFC 8288 parameter order: rel, type, title
const linkHeader = ({ href, rel, type, title }: LinkTag) =>
  pipe(
    [Option.some(`rel="${quoteParam(rel)}"`), linkParam("type", type), linkParam("title", title)],
    Array.getSomes,
    Array.prepend(`<${href}>`),
    Array.join("; ")
  );

export const joinLinkHeader = (links: ReadonlyArray<LinkTag>) => Array.join(Array.map(links, linkHeader), ", ");
