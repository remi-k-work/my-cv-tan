// services, features, and other libraries
import { absoluteUrl } from "./urls";

// types
export interface LinkTag {
  readonly rel: string;
  readonly href: string;
  readonly type?: string;
  readonly title?: string;
}

// One published link inventory feeds HTML links, HTTP headers, discovery documents, and Twin navigation
export const MARKDOWN_MEDIA_TYPE = "text/markdown";
export const AI_INDEX = { name: "llms.txt", url: absoluteUrl("/llms.txt") } as const;
export const ROBOTS_URL = absoluteUrl("/robots.txt");
export const SITEMAP_URL = absoluteUrl("/sitemap.xml");

export const canonicalLink = (href: string): LinkTag => ({ rel: "canonical", href });

// One declaration feeds HTML links, HTTP headers and Twin navigation
export const AI_INDEX_LINK: LinkTag = { rel: "describedby", type: MARKDOWN_MEDIA_TYPE, title: AI_INDEX.name, href: AI_INDEX.url };
