// services, features, and other libraries
import { Array, Option, Record, pipe } from "effect";
import { Headers } from "effect/http";

// types
import type { LinkTag } from "@/domain/links";

const parameterEntry = (key: string, value: string | undefined) =>
  pipe(
    Option.fromNullishOr(value),
    Option.map((value): readonly [string, string] => [key, value])
  );

// Maps one link tag to Effect's link input in RFC 8288 parameter order: rel, type, title
const toLinkInput = (tag: LinkTag): Headers.LinkInput => ({
  target: tag.href,
  rel: [tag.rel],
  params: Record.fromEntries(pipe([parameterEntry("type", tag.type), parameterEntry("title", tag.title)], Array.getSomes)),
});

export const joinLinkHeader = (links: ReadonlyArray<LinkTag>) => Headers.formatLink(Array.map(links, toLinkInput));
