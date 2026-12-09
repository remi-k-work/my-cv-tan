// types
import type { GTFunctionType } from "gt-i18n/types";
import type { SiteLanguage } from "./language";
import type { PageAddress } from "./page-addresses";

export type Translate = GTFunctionType;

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

export interface PageIdentity extends Pick<PageAddress<string>, "canonical"> {
  readonly title: string;
  readonly description: string;
  readonly language: SiteLanguage;
}

export type StaticPageType = "overview" | "education" | "contact";

export type PageType = StaticPageType | "experience";

// One union variant per Page type, so both dispatch points derive from the same taxonomy
export type PageContentByType<ByType extends Record<PageType, object>> = {
  readonly [K in PageType]: { readonly type: K } & ByType[K];
}[PageType];
