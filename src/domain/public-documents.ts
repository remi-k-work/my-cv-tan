// services, features, and other libraries
import { msg } from "gt-i18n";
import { absoluteUrl } from "./urls";

// types
import type { SiteLanguage } from "./language";

// Content signal defining crawler permissions across robots.txt and HTTP headers
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

export const DOWNLOADABLE_DOCUMENTS = [
  { label: msg("CV (English)"), path: "/my-cv.pdf" },
  { label: msg("CV (Polish)"), path: "/my-cv-pl.pdf" },
  { label: msg("Certificates"), path: "/my-certificates.pdf" },
] as const;

export const cvPdfHref = (language: SiteLanguage) => (language === "pl" ? "/my-cv-pl.pdf" : "/my-cv.pdf");

// One crawl catalogue feeds HTML links, HTTP headers and the Markdown discovery lists
export const LLMS_TXT_INDEX = { name: "llms.txt", url: absoluteUrl("/llms.txt") } as const;
export const SITEMAP_INDEX = { name: "sitemap.xml", url: absoluteUrl("/sitemap.xml") } as const;
