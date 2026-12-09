// services, features, and other libraries
import { Array, Option, String, pipe } from "effect";
import { absoluteUrl } from "./urls";

// types
export interface LinkTag {
  readonly rel: string;
  readonly href: string;
  readonly type?: string;
  readonly title?: string;
}

// constants
import { SOCIAL_LINKS } from "./site";

// One published link inventory feeds HTML links, HTTP headers, discovery documents, and Twin navigation
export const AI_INDEX = { name: "llms.txt", url: absoluteUrl("/llms.txt") } as const;
export const ROBOTS_URL = absoluteUrl("/robots.txt");
export const SITEMAP_URL = absoluteUrl("/sitemap.xml");

const quoteParam = String.replaceAll(/["\\]/g, "\\$&");
const linkParam = (key: string, value: string | undefined) =>
  Option.fromUndefinedOr(value).pipe(Option.map((parameter) => `${key}="${quoteParam(parameter)}"`));

// Serializes a link tag in RFC 8288 parameter order: rel, type, title
const linkHeader = ({ href, rel, type, title }: LinkTag) =>
  pipe(
    [linkParam("rel", rel), linkParam("type", type), linkParam("title", title)],
    Array.getSomes,
    Array.join("; "),
    (parameters) => `<${href}>; ${parameters}`
  );

export const joinLinkHeader = (links: ReadonlyArray<LinkTag>) => pipe(links, Array.map(linkHeader), Array.join(", "));
export const canonicalLink = (href: string): LinkTag => ({ rel: "canonical", href });

// Every HTML page advertises the single English Twin, whatever language the page serves
// hreflang belongs on distinct localized HTML URLs, not on this alternate media type
export const twinLink = (twinPath: string): LinkTag => ({
  rel: "alternate",
  type: "text/markdown",
  href: absoluteUrl(twinPath),
});

export const SITEMAP_LINK = { rel: "sitemap", href: SITEMAP_URL } as const;

// One declaration feeds HTML links, HTTP headers and Twin navigation
export const AI_INDEX_LINK: LinkTag = { rel: "describedby", type: "text/plain", title: AI_INDEX.name, href: AI_INDEX.url };
export const AI_INDEX_LINK_HEADER = joinLinkHeader([AI_INDEX_LINK]);

export const ME_LINKS: ReadonlyArray<LinkTag> = Array.map(SOCIAL_LINKS, (href) => ({ rel: "me", href }));
