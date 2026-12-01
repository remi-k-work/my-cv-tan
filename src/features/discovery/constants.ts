// The constants the discovery documents publish: the crawl policy robots.txt declares and every
// other document respects, and the AI guidance llms.txt repeats so a fetcher reading only that one
// document still learns the site's ingestion terms.

import { CONTENT_SIGNAL } from "@/domain/public-documents";

// TanStack routes are published under /api/; this prefix leaves public slugs such as /api-portfolio
// alone
export const ROBOTS_DISALLOW_PATHS = ["/api/"] as const;

// Background and guidance belong before the first H2 in llms.txt: every H2 in that discovery
// document is reserved for a file list
export const AI_NOTES = [
  `Reuse is permitted for search, AI input and AI training (\`Content-Signal: ${CONTENT_SIGNAL}\`).`,
  "Every Markdown twin is an English source document; it does not change with the request's language preferences.",
  "Always cite the clean canonical HTML URL from each document's frontmatter (`canonical:`), not the `.md` URL.",
] as const;