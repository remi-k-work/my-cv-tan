// services, features, and other libraries
import { Array } from "effect";

// constants
import { CONTENT_SIGNAL } from "@/domain/constants";
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";

// TanStack routes are published under /api/; this prefix leaves public slugs such as /api-portfolio alone
const ROBOTS_DISALLOW_PATHS = ["/api/"] as const;

// Shared Crawl policy so robots.txt and sitemap.xml never disagree on disallowed paths
export const isCrawlablePath = (path: string): boolean => !ROBOTS_DISALLOW_PATHS.some((prefix) => path.startsWith(prefix));

const DISALLOW_LINES = Array.join(
  Array.map(ROBOTS_DISALLOW_PATHS, (path) => `Disallow: ${path}`),
  "\n"
);

export const ROBOTS_TXT = `# The same public-content and reuse policy applies to current and future crawlers
User-agent: *
Allow: /
${DISALLOW_LINES}
Content-Signal: ${CONTENT_SIGNAL}

# AI index: ${AI_INDEX.url}
Sitemap: ${SITEMAP_URL}
`;
