// services, features, and other libraries
import { Array } from "effect";
import { joinLinkHeader } from "./link-header";
import { absoluteUrl } from "./urls";

// types
import type { LinkTag } from "./link-header";

// constants
import { SOCIAL_LINKS } from "./site";

// One published link inventory feeds HTML links, HTTP headers, discovery documents, and Twin navigation
export const AI_INDEX = { name: "llms.txt", url: absoluteUrl("/llms.txt") } as const;
export const ROBOTS_URL = absoluteUrl("/robots.txt");
export const SITEMAP_URL = absoluteUrl("/sitemap.xml");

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
