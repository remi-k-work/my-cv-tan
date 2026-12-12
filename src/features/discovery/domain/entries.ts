// services, features, and other libraries
import { Array } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { staticPageAddress } from "@/domain/pages";
import { isCrawlablePath } from "./crawl-policy";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

// Every advertised entry passes the Crawl policy, so a Discovery document cannot point at a path crawlers may not fetch
export const DISCOVERY_ENTRIES = {
  pages: Array.map(Array.filter(STATIC_PAGE_PATHS, isCrawlablePath), (path) => {
    const { canonical, twinUrl } = staticPageAddress(path);
    const { label, indexSummary } = STATIC_PAGES[path];

    return { canonical, twinUrl, label: SOURCE_LOCALIZER.translate(label), summary: indexSummary };
  }),
  documents: Array.map(
    Array.filter(DOWNLOADABLE_DOCUMENTS, ({ path }) => isCrawlablePath(path)),
    ({ label, path }) => ({
      canonical: absoluteUrl(path),
      label: SOURCE_LOCALIZER.translate(label),
    })
  ),
};
