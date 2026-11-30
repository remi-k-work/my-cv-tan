// The `<link>` vocabulary every surface publishes: the LinkTag shape, RFC 8288 serialization,
// the canonical/author/alternate builders, and the discovery projections (sitemap, llms indexes,
// rel=me) built from ./discovery

// services, features, and other libraries
import { Array, Option, String, pipe } from "effect";
import { absoluteUrl } from "./urls";

// constants
import { SOCIAL_LINKS } from "./site";
import { AI_DISCOVERY_INDEXES, SITEMAP_INDEX } from "./discovery";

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
export const canonicalLink = (href: string): LinkTag => ({ rel: "canonical", href });
export const authorLink = (href: string): LinkTag => ({ rel: "author", href });

// Every HTML page advertises the single English Markdown twin, whatever language the page serves
// hreflang belongs on distinct localized HTML URLs, not on this alternate media type
export const markdownRepresentationLink = (markdownPath: string): LinkTag => ({
  rel: "alternate",
  type: "text/markdown",
  href: absoluteUrl(markdownPath),
});

export const SITEMAP_LINK = { rel: "sitemap", href: SITEMAP_INDEX.url } as const;

// The one AI-index catalogue also feeds Markdown navigation, so every projection discovers the same documents
export const AI_DISCOVERY_LINKS: ReadonlyArray<LinkTag> = Array.map(AI_DISCOVERY_INDEXES, ({ name, url }) => ({
  rel: "describedby",
  type: "text/plain",
  title: name,
  href: url,
}));

// Discovery documents name other crawl surfaces, never a redundant reference to themselves
export const aiDiscoveryLinkHeader = (selfUrl?: string) => joinLinkHeader(Array.filter(AI_DISCOVERY_LINKS, ({ href }) => href !== selfUrl));
export const AI_DISCOVERY_LINK_HEADER = aiDiscoveryLinkHeader();

export const ME_LINKS: ReadonlyArray<LinkTag> = Array.map(SOCIAL_LINKS, (href) => ({ rel: "me", href }));
