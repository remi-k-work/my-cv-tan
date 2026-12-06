// services, features, and other libraries
import { msg } from "gt-i18n";

// types
import type { SiteLanguage } from "./language";

// constants
const CV_PATHS = { en: "/my-cv.pdf", pl: "/my-cv-pl.pdf" } as const satisfies Record<SiteLanguage, string>;

export const DOWNLOADABLE_DOCUMENTS = [
  { label: msg("CV (English)"), path: CV_PATHS.en },
  { label: msg("CV (Polish)"), path: CV_PATHS.pl },
  { label: msg("Certificates"), path: "/my-certificates.pdf" },
] as const;

export const cvPdfHref = (language: SiteLanguage) => CV_PATHS[language];
