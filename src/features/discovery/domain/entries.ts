// services, features, and other libraries
import { Array } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { staticPageAddress } from "@/domain/pages";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

export const DISCOVERY_ENTRIES = {
  pages: Array.map(STATIC_PAGE_PATHS, (path) => {
    const { canonical, twinUrl } = staticPageAddress(path);
    const { label, indexSummary } = STATIC_PAGES[path];

    return { path, canonical, twinUrl, label: SOURCE_LOCALIZER.translate(label), summary: indexSummary };
  }),
  documents: Array.map(DOWNLOADABLE_DOCUMENTS, ({ label, path }) => ({
    path,
    canonical: absoluteUrl(path),
    label: SOURCE_LOCALIZER.translate(label),
  })),
};
