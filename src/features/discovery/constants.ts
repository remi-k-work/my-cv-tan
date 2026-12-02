// services, features, and other libraries
import { absoluteUrl } from "@/domain/urls";

// constants
import { CONTENT_SIGNAL } from "@/domain/constants";

// TanStack routes are published under /api/; this prefix leaves public slugs such as /api-portfolio alone
export const ROBOTS_DISALLOW_PATHS = ["/api/"] as const;
export const ROBOTS_URL = absoluteUrl("/robots.txt");

// Background and guidance belong before the first H2 in llms.txt: every H2 in that discovery document is reserved for a file list
export const AI_NOTES = [
  `Reuse is permitted for search, AI input and AI training (\`Content-Signal: ${CONTENT_SIGNAL}\`).`,
  "Every Markdown twin is an English source document; it does not change with the request's language preferences.",
  "Always cite the clean canonical HTML URL from each document's frontmatter (`canonical:`), not the `.md` URL.",
] as const;

// The five characters XML reserves, mapped to their entity references
export const XML_ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

// oxlint-disable-next-line no-control-regex -- the ranges are the XML 1.0 character production, not accidental control characters
export const XML_INVALID_CHARACTERS = /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;
export const XML_SPECIAL_CHARACTERS = /[&<>"']/g;
