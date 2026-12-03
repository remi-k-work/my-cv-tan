// services, features, and other libraries
import { Array, Record } from "effect";
import { staticPage } from "@/domain/pages";

// types
import type { PagePath, Localizer } from "@/domain/models";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES } from "@/domain/pages";

// The page facts a discovery document needs: the sitemap names the SEO title and image;
// llms.txt names the label, Twin and summary
interface PageDiscoveryEntry {
  readonly kind: "page";
  readonly path: PagePath;
  readonly canonical: string;
  readonly twinPath: string;
  readonly label: string;
  readonly title: string;
  readonly indexSummary: string;
}

interface DownloadDiscoveryEntry {
  readonly kind: "download";
  readonly path: string;
  readonly label: string;
}

export type DiscoveryEntry = PageDiscoveryEntry | DownloadDiscoveryEntry;

export const isPageEntry = (entry: DiscoveryEntry): entry is PageDiscoveryEntry => entry.kind === "page";
export const isDownloadEntry = (entry: DiscoveryEntry): entry is DownloadDiscoveryEntry => entry.kind === "download";

// One ordered projection of the static pages and downloadable documents every discovery document
// lists; pages retain the authored declaration order, downloads follow. Discovery documents are
// English-only, so labels stay the authored source; the caller passes SOURCE_LOCALIZER for the
// page identity too
export const discoveryEntries = (localizer: Localizer): ReadonlyArray<DiscoveryEntry> => [
  ...Array.map(Record.keys(STATIC_PAGES), (path) => {
    const { canonical, twinPath, title } = staticPage(path, localizer);
    const { label, indexSummary } = STATIC_PAGES[path];

    return {
      kind: "page" as const,
      path,
      canonical,
      twinPath,
      label,
      title,
      indexSummary,
    };
  }),
  ...Array.map(DOWNLOADABLE_DOCUMENTS, ({ label, path }) => ({
    kind: "download" as const,
    path,
    label,
  })),
];
