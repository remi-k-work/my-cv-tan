// services, features, and other libraries
import { Schema } from "effect";

// types
import type { GTFunctionType } from "gt-i18n/types";
import type { SiteLanguage } from "./language";

export type Translate = GTFunctionType;
export type StaticPagePath = typeof StaticPagePath.Type;

export interface Localizer {
  readonly language: SiteLanguage;
  readonly translate: Translate;
}

export type Localized<A> = A & Localizer;

export interface ImageFacts {
  readonly src: string;
  readonly mime: "image/jpeg" | "image/webp";
  readonly width: number;
  readonly height: number;
}

export interface PageIdentity {
  readonly title: string;
  readonly description: string;
  readonly canonical: string;
  readonly language: SiteLanguage;
}

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "./constants";

// The static page paths every surface addresses by one of; the page definitions live in ./pages
export const StaticPagePath = Schema.Literals([HOME_PATH, EDUCATION_PATH, CONTACT_PATH]);
