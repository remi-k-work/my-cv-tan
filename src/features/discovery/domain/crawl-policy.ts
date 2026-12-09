// constants
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";

// Content-use preference shared by robots.txt and the AI index
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

// TanStack routes are published under /api/; this prefix leaves public slugs such as /api-portfolio alone
const DISALLOWED_PATH_PREFIXES = ["/api/"] as const;

// Shared Crawl policy so robots.txt and sitemap.xml never disagree on disallowed paths
export const isCrawlablePath = (path: string): boolean => !DISALLOWED_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));

const DISALLOW_LINES = DISALLOWED_PATH_PREFIXES.map((path) => `Disallow: ${path}`).join("\n");

export const ROBOTS_TXT = `# The same public-content and reuse policy applies to current and future crawlers
User-agent: *
Allow: /
${DISALLOW_LINES}
Content-Signal: ${CONTENT_SIGNAL}

# AI index: ${AI_INDEX.url}
Sitemap: ${SITEMAP_URL}
`;
