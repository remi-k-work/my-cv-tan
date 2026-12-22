// services, features, and other libraries
import { Array, Option, String, pipe } from "effect";

// types
import type { PageAddress } from "@/domain/page-addresses";

// constants
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";

export const CRAWL_DISALLOW = ["/api/"] as const;
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

// robots.txt renders the same policy that gates Discovery entries and overview graph collections
export const ROBOTS_TXT = Array.join(
  [
    "# The same public-content and reuse policy applies to current and future crawlers",
    "User-agent: *",
    "Allow: /",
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

// Resolve both absolute and relative inputs from the site root without letting URL parsing decode again,
// treat encoded ?/# characters as delimiters, or interpret leading slashes as a network-path reference
const normalizePath = (path: string) => {
  const escaped = pipe(path, String.replaceAll("\\", "/"), String.replaceAll("%", "%25"), String.replaceAll("?", "%3F"), String.replaceAll("#", "%23"));
  const rootRelative = String.startsWith(escaped, "/") ? `.${escaped}` : `./${escaped}`;
  return String.replace(new URL(rootRelative, "https://crawl.invalid").pathname, /^\/+/, "/");
};

// A published document may advertise only a path crawlers are allowed to fetch.
// Disallow entries are literal path prefixes: "/api/" blocks its descendants, not "/api" itself.
export const isCrawlablePath = (path: string) => {
  const decodedPath = Option.getOrElse(decodePath(path), () => path);
  const normalizedPath = normalizePath(decodedPath);
  return !Array.some(CRAWL_DISALLOW, (prefix) => String.startsWith(normalizedPath, prefix));
};

// Publishing both sides of a Page address requires both to stay outside disallowed namespaces
export const isCrawlableAddress = ({ path, twinPath }: Pick<PageAddress, "path" | "twinPath">) => isCrawlablePath(path) && isCrawlablePath(twinPath);
