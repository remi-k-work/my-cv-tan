// types
import type { PageAddress } from "@/domain/page-addresses";
import type { StaticPagePath, StaticPageTypeOfPath } from "@/domain/pages";
import type { PageIdentity } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList, ExperiencePageMetadata } from "@/features/experience/domain/models";
import type { MatchChain } from "./route-matches";

// Content loaded for each Page type; overview groups have already passed the shared Experience publication policy
export type PageContent =
  | { readonly type: "overview"; readonly employment: ExperienceList; readonly portfolio: ExperienceList }
  | { readonly type: "education"; readonly educationList: EducationList }
  | { readonly type: "contact" }
  | { readonly type: "experience"; readonly experience: Experience };

// Static content and its route-owned address share one path literal; Experience content accepts any dynamic page address
type PageAddressFor<Content extends PageContent> = Content extends { readonly type: "experience" }
  ? PageAddress
  : {
      [Path in StaticPagePath]: Content extends { readonly type: StaticPageTypeOfPath<Path> } ? PageAddress<Path> : never;
    }[StaticPagePath];

// Generic callers preserve Content without distributing it; the public input then distributes into correlated arms
export type PageHeadInputFor<Content extends PageContent> = Content & { readonly address: PageAddressFor<Content> };
export type PageHeadInput<Content extends PageContent = PageContent> = Content extends unknown ? PageHeadInputFor<Content> : never;

// Social metadata and Structured data consume one identified projection; only Experience content carries article metadata
export type PageProjection =
  | (Exclude<PageContent, { readonly type: "experience" }> & { readonly identity: PageIdentity })
  | (Extract<PageContent, { readonly type: "experience" }> & { readonly identity: PageIdentity & ExperiencePageMetadata });

// Routes supply possibly unavailable content and its owned address; each runtime adds either match state or the match chain
export interface RouteHeadInput<Content extends PageContent> {
  readonly page: Content | null | undefined;
  readonly address: PageAddressFor<Content>;
}

export type DocumentHeadInput<Content extends PageContent> = RouteHeadInput<Content> & { readonly matches: MatchChain };
