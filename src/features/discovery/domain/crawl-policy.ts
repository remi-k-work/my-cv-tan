// services, features, and other libraries
import { Option } from "effect";

// types
import type { PageAddress } from "@/domain/page-addresses";

// constants
export const CRAWL_ALLOW = "/";
export const CRAWL_DISALLOW = ["/api/"] as const;
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

const decodePath = Option.liftThrowable(decodeURIComponent);

// Normalize dot segments without letting URL parsing decode again or treat encoded ?/# characters as delimiters.
// The relative form keeps leading // in the path; collapsing it prevents an alternate spelling of a disallowed namespace.
const normalizePath = (path: string) =>
  new URL(`.${path.replaceAll("%", "%25").replaceAll("?", "%3F").replaceAll("#", "%23")}`, "https://crawl.invalid").pathname.replace(/^\/+/, "/");

// A Discovery document may advertise only a path crawlers are allowed to fetch.
// Decode once so an encoded separator cannot bypass a disallow prefix; malformed escapes remain literal.
export const isCrawlablePath = (path: string) => {
  const decodedPath = Option.getOrElse(decodePath(path), () => path);
  const normalizedPath = normalizePath(decodedPath);
  return !CRAWL_DISALLOW.some((prefix) => normalizedPath.startsWith(prefix));
};

// Discovery advertises both sides of a Page address; neither may lead retrieval into a disallowed namespace
export const isCrawlableAddress = ({ path, twinPath }: Pick<PageAddress, "path" | "twinPath">) => isCrawlablePath(path) && isCrawlablePath(twinPath);
