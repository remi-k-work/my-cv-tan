// services, features, and other libraries
import { Headers } from "effect/http";

// types
import type { LinkTag } from "@/domain/links";

// Maps one link tag to Effect's link input in RFC 8288 parameter order: rel, type, title
const toLinkInput = ({ href, rel, type, title }: LinkTag): Headers.LinkInput => ({
  target: href,
  rel: [rel],
  params: {
    ...(type === undefined ? {} : { type }),
    ...(title === undefined ? {} : { title }),
  },
});

export const joinLinkHeader = (links: ReadonlyArray<LinkTag>) => Headers.formatLink(links.map(toLinkInput));
