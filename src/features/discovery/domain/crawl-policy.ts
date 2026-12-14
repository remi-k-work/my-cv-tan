// services, features, and other libraries
import { Array, Option } from "effect";

// types
import type { PageAddress } from "@/domain/page-addresses";

// constants
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";

export const CRAWL_ALLOW = "/";
export const CRAWL_DISALLOW = ["/api/"] as const;
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

// robots.txt renders the same policy that gates every Discovery catalog entry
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

const decodePath = Option.liftThrowable(decodeURIComponent);

// Normalize dot segments without letting URL parsing decode again or treat encoded ?/# characters as delimiters.
// The relative form keeps leading // in the path; collapsing it prevents an alternate spelling of a disallowed namespace.
const normalizePath = (path: string) =>
  new URL(`.${path.replaceAll("%", "%25").replaceAll("?", "%3F").replaceAll("#", "%23")}`, "https://crawl.invalid").pathname.replace(/^\/+/, "/");

// A published document may advertise only a path crawlers are allowed to fetch.
// Decode once so an encoded separator cannot bypass a disallow prefix; malformed escapes remain literal.
export const isCrawlablePath = (path: string) => {
  const decodedPath = Option.getOrElse(decodePath(path), () => path);
  const normalizedPath = normalizePath(decodedPath);
  return !CRAWL_DISALLOW.some((prefix) => normalizedPath.startsWith(prefix));
};

// Publishing both sides of a Page address requires both to stay outside disallowed namespaces.
export const isCrawlableAddress = ({ path, twinPath }: Pick<PageAddress, "path" | "twinPath">) => isCrawlablePath(path) && isCrawlablePath(twinPath);
