// services, features, and other libraries
import { Array, pipe } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { staticPageAddress } from "@/domain/pages";

// types
import type { StaticPagePath } from "@/domain/pages";

// constants
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";
const DISALLOWED_PATH_PREFIXES = ["/api/"] as const;

// robots.txt and sitemap.xml share one public-address policy.
export const isCrawlablePath = (path: string): boolean => !DISALLOWED_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));

export const ROBOTS_TXT = `# The same public-content and reuse policy applies to current and future crawlers
User-agent: *
Allow: /
${pipe(
  DISALLOWED_PATH_PREFIXES,
  Array.map((path) => `Disallow: ${path}`),
  Array.join("\n")
)}
Content-Signal: ${CONTENT_SIGNAL}

# AI index: ${AI_INDEX.url}
Sitemap: ${SITEMAP_URL}
`;

const pageEntry = (path: StaticPagePath) => {
  const { canonical, twinUrl } = staticPageAddress(path);
  const { label, indexSummary } = STATIC_PAGES[path];

  return { path, canonical, twinUrl, label: SOURCE_LOCALIZER.translate(label), summary: indexSummary };
};

export const DISCOVERY_ENTRIES = {
  pages: Array.map(STATIC_PAGE_PATHS, pageEntry),
  documents: Array.map(DOWNLOADABLE_DOCUMENTS, ({ label, path }) => ({
    path,
    canonical: absoluteUrl(path),
    label: SOURCE_LOCALIZER.translate(label),
  })),
};
