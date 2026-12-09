// services, features, and other libraries
import { Array } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { STATIC_PAGES, STATIC_PAGE_PATHS, staticPageAddress } from "@/domain/pages";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

// types
import type { StaticPagePath } from "@/domain/pages";

// One listed thing each Discovery document needs to name: a Static page carries its Twin and summary, a Downloadable document does not
export type DiscoveryEntry =
  | {
      readonly kind: "page";
      readonly path: StaticPagePath;
      readonly canonical: string;
      readonly twinUrl: string;
      readonly label: string;
      readonly summary: string;
    }
  | { readonly kind: "document"; readonly path: string; readonly canonical: string; readonly label: string };

// Discovery documents are English-only, so the projection resolves source copy once
const pageEntry = (path: StaticPagePath): DiscoveryEntry => {
  const { canonical, twinUrl } = staticPageAddress(path);
  const { label, indexSummary } = STATIC_PAGES[path];

  return { kind: "page", path, canonical, twinUrl, label: SOURCE_LOCALIZER.translate(label), summary: indexSummary };
};

const documentEntry = ({ label, path }: (typeof DOWNLOADABLE_DOCUMENTS)[number]): DiscoveryEntry => ({
  kind: "document",
  path,
  canonical: absoluteUrl(path),
  label: SOURCE_LOCALIZER.translate(label),
});

export const DISCOVERY_ENTRIES: ReadonlyArray<DiscoveryEntry> = [
  ...Array.map(STATIC_PAGE_PATHS, pageEntry),
  ...Array.map(DOWNLOADABLE_DOCUMENTS, documentEntry),
];
