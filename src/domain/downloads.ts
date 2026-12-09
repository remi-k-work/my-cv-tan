// services, features, and other libraries
import { Record } from "effect";
import { msg } from "gt-i18n";

// types
import type { SiteLanguage } from "./language";

// The label is presentation; the key is the stable name every Surface resolves the document through
export const DOWNLOADABLE_DOCUMENTS_BY_KEY = {
  "cv-en": { key: "cv-en", label: msg("CV (English)"), path: "/my-cv.pdf" },
  "cv-pl": { key: "cv-pl", label: msg("CV (Polish)"), path: "/my-cv-pl.pdf" },
  certificates: { key: "certificates", label: msg("Certificates"), path: "/my-certificates.pdf" },
} as const;

export const DOWNLOADABLE_DOCUMENTS = Record.values(DOWNLOADABLE_DOCUMENTS_BY_KEY);

// The header asks for the CV in the visitor's language; the derived key fails to compile until that CV exists
export const cvPdfHref = (language: SiteLanguage) => DOWNLOADABLE_DOCUMENTS_BY_KEY[`cv-${language}`].path;
