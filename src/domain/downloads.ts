// services, features, and other libraries
import { msg } from "gt-i18n";

// types
import type { SiteLanguage } from "./language";

// The label is presentation; the key is the stable name every Surface resolves the document through
export const DOWNLOADABLE_DOCUMENTS = [
  { key: "cv-en", label: msg("CV (English)"), path: "/my-cv.pdf" },
  { key: "cv-pl", label: msg("CV (Polish)"), path: "/my-cv-pl.pdf" },
  { key: "certificates", label: msg("Certificates"), path: "/my-certificates.pdf" },
] as const;

export type DownloadableDocument = (typeof DOWNLOADABLE_DOCUMENTS)[number];
export type DownloadableDocumentKey = DownloadableDocument["key"];

const DOWNLOADABLE_DOCUMENTS_BY_KEY = new Map<DownloadableDocumentKey, DownloadableDocument>(
  DOWNLOADABLE_DOCUMENTS.map((document) => [document.key, document] as const)
);

// A key is total by type; the guard turns a missing document into a hard error instead of a dead link.
// The generic return keeps a literal key tied to its own document, so callers keep the precise path type.
export const downloadableDocument = <K extends DownloadableDocumentKey>(key: K): Extract<DownloadableDocument, { key: K }> => {
  const document = DOWNLOADABLE_DOCUMENTS_BY_KEY.get(key);

  if (document === undefined) throw new Error(`Unknown Downloadable document: ${key}`);

  return document as Extract<DownloadableDocument, { key: K }>;
};

// The header asks for the CV in the visitor's language; the derived key fails to compile until that CV exists
export const cvPdfHref = (language: SiteLanguage) => downloadableDocument(`cv-${language}`).path;
