// Resolve an optional language override against the locale selected for the active request.

// services, features, and other libraries
import { Option } from "effect";
import { getLocale } from "gt-tanstack-start";
import { preferredLanguageFromLocale } from "@/domain/language";

// types
import type { SiteLanguage } from "@/domain/language";

export const requestPreferredLanguage = (override: Option.Option<SiteLanguage>): SiteLanguage =>
  Option.getOrElse(override, () => preferredLanguageFromLocale(getLocale()));
