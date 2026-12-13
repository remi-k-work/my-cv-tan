// services, features, and other libraries
import { Array } from "effect";

// constants
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";
import { CONTENT_SIGNAL, CRAWL_ALLOW, CRAWL_DISALLOW } from "@/domain/crawl-policy";

// robots.txt is the Crawl policy rendered as crawler rules; the policy itself is the single owner
export const ROBOTS_TXT = Array.join(
  [
    "# The same public-content and reuse policy applies to current and future crawlers",
    "User-agent: *",
    `Allow: ${CRAWL_ALLOW}`,
    ...Array.map(CRAWL_DISALLOW, (prefix) => `Disallow: ${prefix}`),
    `Content-Signal: ${CONTENT_SIGNAL}`,
    "",
    `# AI index: ${AI_INDEX.url}`,
    `Sitemap: ${SITEMAP_URL}`,
    "",
  ],
  "\n"
);
