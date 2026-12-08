// services, features, and other libraries
import { Record } from "effect";
import { msg } from "gt-i18n";

// types
import type { SiteLanguage } from "./language";

// The label is presentation; the key is the stable name every Surface resolves the document through
const DOCUMENTS_BY_KEY = {
  "cv-en": { key: "cv-en", label: msg("CV (English)"), path: "/my-cv.pdf" },
  "cv-pl": { key: "cv-pl", label: msg("CV (Polish)"), path: "/my-cv-pl.pdf" },
  certificates: { key: "certificates", label: msg("Certificates"), path: "/my-certificates.pdf" },
} as const;

type DownloadableDocument = (typeof DOCUMENTS_BY_KEY)[keyof typeof DOCUMENTS_BY_KEY];
type DownloadableDocumentKey = keyof typeof DOCUMENTS_BY_KEY;

export const DOWNLOADABLE_DOCUMENTS: ReadonlyArray<DownloadableDocument> = Record.values(DOCUMENTS_BY_KEY);
export const downloadableDocument = <K extends DownloadableDocumentKey>(key: K): (typeof DOCUMENTS_BY_KEY)[K] => DOCUMENTS_BY_KEY[key];

// The header asks for the CV in the visitor's language; the derived key fails to compile until that CV exists
export const cvPdfHref = (language: SiteLanguage) => downloadableDocument(`cv-${language}`).path;
