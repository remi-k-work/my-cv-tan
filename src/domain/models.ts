// The shared identity and i18n contracts every surface projects: the translator types, the written
// image facts, and the page identity. The language vocabulary lives in ./language and the rotating
// page-highlight schema with the data feature that validates it.

// services, features, and other libraries
import { Schema } from "effect";

// types
import type { GTFunctionType } from "gt-i18n/types";
import type { SiteLanguage } from "./language";

// Resolves a msg()-registered source string into the requested language; injected so the
// pure builders stay testable while the service decides where translations come from; this is GT's
// own signature, so a source carrying `{placeholders}` resolves and interpolates in one step
export type Translate = GTFunctionType;

// A language together with the translator resolved for it at the request boundary. Pure builders
// receive this instead of reading the process-wide cache themselves, so a head is one dependency
// and tests can translate without priming that cache
export interface Localizer {
  readonly language: SiteLanguage;
  readonly translate: Translate;
}

// A value paired with the language and translator resolved for it at the request boundary, so a
// pure projection is one dependency and tests can translate without priming the process-wide cache
export type Localized<A> = A & Localizer;

// Written facts about a published image. Shared by social cards, JSON-LD and the sitemap so every
// surface describes the same file with the same dimensions and MIME type
export interface ImageFacts {
  readonly src: string;
  readonly mime: "image/jpeg" | "image/webp";
  readonly width: number;
  readonly height: number;
}

// The identity every published page's surfaces must agree on: one unbranded title, one description,
// one canonical URL and one language; HTML heads brand the title, Markdown frontmatter serializes
// it, and JSON-LD cites the same canonical URL and description, so the surfaces cannot drift
export interface PageIdentity {
  readonly title: string;
  readonly description: string;
  readonly canonical: string;
  readonly language: SiteLanguage;
}

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "./constants";

// The static page paths every surface addresses by one of; the ordered catalogue lives in ./pages
export const PagePath = Schema.Literals([HOME_PATH, EDUCATION_PATH, CONTACT_PATH]);
export type PagePath = typeof PagePath.Type;
