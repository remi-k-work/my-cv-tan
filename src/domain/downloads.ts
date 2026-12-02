// services, features, and other libraries
import { msg } from "gt-i18n";

// types
import type { SiteLanguage } from "./language";

// constants
export const DOWNLOADABLE_DOCUMENTS = [
  { label: msg("CV (English)"), path: "/my-cv.pdf" },
  { label: msg("CV (Polish)"), path: "/my-cv-pl.pdf" },
  { label: msg("Certificates"), path: "/my-certificates.pdf" },
] as const;

export const cvPdfHref = (language: SiteLanguage) => (language === "pl" ? "/my-cv-pl.pdf" : "/my-cv.pdf");
