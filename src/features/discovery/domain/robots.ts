// constants
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";

export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";
const DISALLOWED_PATH_PREFIX = "/api/";

export const ROBOTS_TXT = `# The same public-content and reuse policy applies to current and future crawlers
User-agent: *
Allow: /
Disallow: ${DISALLOWED_PATH_PREFIX}
Content-Signal: ${CONTENT_SIGNAL}

# AI index: ${AI_INDEX.url}
Sitemap: ${SITEMAP_URL}
`;
