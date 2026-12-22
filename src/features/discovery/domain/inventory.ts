// services, features, and other libraries
import { Array, Result } from "effect";
import { absoluteUrl, encodeUrlPath } from "@/domain/urls";
import { staticPageAddress } from "@/domain/pages";
import { isCrawlableAddress, isCrawlablePath } from "@/domain/crawl-policy";

// types
export interface DiscoveryPage {
  readonly canonical: string;
  readonly twinUrl: string;
  readonly title: string;
  readonly summary: string;
}

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { STATIC_PAGES } from "@/domain/pages";
import { STATIC_PAGE_PATHS } from "@/domain/page-paths";

// Fixed public entries are projected once; every advertised address passes the policy rendered by robots.txt
const pages: ReadonlyArray<DiscoveryPage> = Array.filterMap(STATIC_PAGE_PATHS, (path) => {
  const address = staticPageAddress(path);
  if (!isCrawlableAddress(address)) return Result.failVoid;

  const { title, indexSummary } = STATIC_PAGES[path];
  return Result.succeed({
    canonical: address.canonical,
    twinUrl: address.twinUrl,
    title: SOURCE_LOCALIZER.translate(title),
    summary: indexSummary,
  });
});

const documents = Array.filterMap(DOWNLOADABLE_DOCUMENTS, ({ label, path }) =>
  isCrawlablePath(path) ? Result.succeed({ canonical: absoluteUrl(encodeUrlPath(path)), label: SOURCE_LOCALIZER.translate(label) }) : Result.failVoid
);

export const DISCOVERY_INVENTORY = { pages, documents } as const;
