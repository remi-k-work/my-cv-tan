// services, features, and other libraries
import { Option } from "effect";

// constants
export const CRAWL_ALLOW = "/";
export const CRAWL_DISALLOW = ["/api/"] as const;
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

const decodePath = Option.liftThrowable(decodeURIComponent);

// A Discovery document may advertise only a path crawlers are allowed to fetch.
// Decode once so an encoded separator cannot bypass a disallow prefix; malformed escapes remain literal.
export const isCrawlablePath = (path: string) => {
  const decodedPath = Option.getOrElse(decodePath(path), () => path);
  return !CRAWL_DISALLOW.some((prefix) => decodedPath.startsWith(prefix));
};
