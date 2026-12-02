// services, features, and other libraries
import { Array } from "effect";

// constants
import { ROBOTS_DISALLOW_PATHS } from "./constants";
import { CONTENT_SIGNAL } from "@/domain/constants";
import { LLMS_TXT_INDEX, SITEMAP_INDEX } from "@/domain/links";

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
