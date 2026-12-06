// TanStack routes are published under /api/; this prefix leaves public slugs such as /api-portfolio alone
export const DISALLOWED_PATH_PREFIXES = ["/api/"] as const;

// Shared Crawl policy so robots.txt and sitemap.xml never disagree on disallowed paths
export const isCrawlablePath = (path: string): boolean => !DISALLOWED_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
