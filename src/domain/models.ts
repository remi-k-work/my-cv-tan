// types
import type { GTFunctionType } from "gt-i18n/types";
import type { SiteLanguage } from "./language";

export type Translate = GTFunctionType;

export interface Localizer {
  readonly language: SiteLanguage;
  readonly translate: Translate;
}

export interface ImageFacts {
  readonly src: string;
  readonly mime: "image/jpeg" | "image/webp";
  readonly width: number;
  readonly height: number;
}

export interface PageIdentity {
  readonly canonical: string;
  readonly title: string;
  readonly description: string;
  readonly language: SiteLanguage;
}
