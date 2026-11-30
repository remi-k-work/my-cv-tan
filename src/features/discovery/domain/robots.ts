// services, features, and other libraries
import { Array, String } from "effect";

// constants
import { CONTENT_SIGNAL, LLMS_TXT_INDEX, SITEMAP_INDEX } from "@/domain/public-documents";

// TanStack routes are published under /api/; this prefix leaves public slugs such as /api-portfolio alone
const ROBOTS_DISALLOW_PATHS = ["/api/"] as const;

// Shared crawl policy predicate so robots.txt and sitemap.xml can never disagree on disallowed paths
export const isCrawlablePath = (path: string): boolean => Array.every(ROBOTS_DISALLOW_PATHS, (prefix) => !String.startsWith(prefix)(path));

const DISALLOW_LINES = Array.join(
  Array.map(ROBOTS_DISALLOW_PATHS, (path) => `Disallow: ${path}`),
  "\n"
);

export const ROBOTS_TXT = `# The same public-content and reuse policy applies to current and future crawlers
User-agent: *
Allow: /
${DISALLOW_LINES}
Content-Signal: ${CONTENT_SIGNAL}

# AI discovery: ${LLMS_TXT_INDEX.url}
Sitemap: ${SITEMAP_INDEX.url}
`;
