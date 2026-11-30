// Everything the site advertises to crawlers and AI fetchers as data: the reuse signal, the
// discovery document hrefs (llms, sitemap, downloadable documents) and the catalogues every surface
// reads; the `<link>` and `Link:` header projections built from them live in ./links

// services, features, and other libraries
import { Array } from "effect";
import { msg } from "gt-i18n";
import { absoluteUrl } from "./urls";

// types
import type { PreferredLanguage } from "./models";

// Content signal defining crawler permissions across robots.txt and HTTP headers
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

const LLMS_TXT_HREF = "/llms.txt";
const SITEMAP_HREF = "/sitemap.xml";

// One CV PDF per language; the download catalogue and the header nav both read this declaration
const CV_PDF_HREF: Record<PreferredLanguage, string> = { en: "/my-cv.pdf", pl: "/my-cv-pl.pdf" };
export const CERTIFICATES_HREF = "/my-certificates.pdf";

export const DOWNLOADABLE_DOCUMENTS = [
  { label: msg("CV (English)"), href: CV_PDF_HREF.en },
  { label: msg("CV (Polish)"), href: CV_PDF_HREF.pl },
  { label: msg("Certificates"), href: CERTIFICATES_HREF },
] as const;

export const DOWNLOADABLE_DOCUMENT_PATHS = Array.map(DOWNLOADABLE_DOCUMENTS, ({ href }) => href);

export const cvPdfHref = (preferredLanguage: PreferredLanguage) => CV_PDF_HREF[preferredLanguage];

// One crawl catalogue feeds HTML links, HTTP headers and the Markdown discovery lists
export const LLMS_TXT_INDEX = { name: "llms.txt", summary: "this index", url: absoluteUrl(LLMS_TXT_HREF) } as const;
export const SITEMAP_INDEX = { name: "sitemap.xml", summary: "sitemap", url: absoluteUrl(SITEMAP_HREF) } as const;
export const AI_DISCOVERY_INDEXES = [LLMS_TXT_INDEX] as const;
