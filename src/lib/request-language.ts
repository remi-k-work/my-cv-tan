// services, features, and other libraries
import { getLocale } from "gt-tanstack-start";
import { preferredLanguageFromLocale } from "@/domain/language";

// types
import type { SiteLanguage } from "@/domain/language";

// The request-scoped locale GT's router integration establishes, mapped to the site language data reads take
// Server-only: import it from server entries, never from a module that reaches the client bundle
export const requestLanguage = (readLocale: () => string = getLocale): SiteLanguage => preferredLanguageFromLocale(readLocale());
