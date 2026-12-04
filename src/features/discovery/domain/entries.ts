// services, features, and other libraries
import { Array, Record } from "effect";

// types
import type { StaticPagePath } from "@/domain/models";

interface PageDiscoveryEntry {
  readonly kind: "page";
  readonly path: StaticPagePath;
  readonly canonical: string;
  readonly twinPath: string;
  readonly label: string;
  readonly indexSummary: string;
}

interface DownloadDiscoveryEntry {
  readonly kind: "download";
  readonly path: string;
  readonly label: string;
}

type DiscoveryEntry = PageDiscoveryEntry | DownloadDiscoveryEntry;

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES, staticPage } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

export const isPageEntry = (entry: DiscoveryEntry): entry is PageDiscoveryEntry => entry.kind === "page";
export const isDownloadEntry = (entry: DiscoveryEntry): entry is DownloadDiscoveryEntry => entry.kind === "download";

// One ordered English source projection for every Discovery document.
export const DISCOVERY_ENTRIES: ReadonlyArray<DiscoveryEntry> = [
  ...Array.map(Record.keys(STATIC_PAGES), (path) => {
    const { canonical, twinPath } = staticPage(path, SOURCE_LOCALIZER);
    const { label, indexSummary } = STATIC_PAGES[path];
    return { kind: "page" as const, path, canonical, twinPath, label, indexSummary };
  }),
  ...Array.map(DOWNLOADABLE_DOCUMENTS, ({ label, path }) => ({ kind: "download" as const, path, label })),
];
