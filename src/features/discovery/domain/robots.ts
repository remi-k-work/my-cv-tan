// constants
import { CONTENT_SIGNAL } from "@/domain/constants";
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";
import { DISALLOWED_PATH_PREFIXES } from "./crawl-policy";

const DISALLOW_LINES = DISALLOWED_PATH_PREFIXES.map((path) => `Disallow: ${path}`).join("\n");

export const ROBOTS_TXT = `# The same public-content and reuse policy applies to current and future crawlers
User-agent: *
Allow: /
${DISALLOW_LINES}
Content-Signal: ${CONTENT_SIGNAL}

# AI index: ${AI_INDEX.url}
Sitemap: ${SITEMAP_URL}
`;
