// The one Crawl policy robots.txt and the sitemap share: the addresses crawlers may fetch and the
// reuse signal every Discovery document publishes. Keeping both here, rather than inside the robots
// document, is what stops robots.txt and the advertised entries from drifting apart.

export const CRAWL_ALLOW = "/";
export const CRAWL_DISALLOW = ["/api/"] as const;
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

// A Discovery document may advertise only a path crawlers are allowed to fetch
export const isCrawlablePath = (path: string) => !CRAWL_DISALLOW.some((prefix) => path.startsWith(prefix));
