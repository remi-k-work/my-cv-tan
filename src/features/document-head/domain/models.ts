// types
import type { JsonLdScript } from "@/features/jsonld/domain/models";
import type { LinkTag } from "@/domain/links";
import type { ImageFacts, Localizer, PageIdentity } from "@/domain/models";
import type { ExperienceSection } from "@/features/experience/domain/models";

export type MetaTag =
  | { readonly charSet: "utf-8" }
  | { readonly title: string }
  | { readonly name: string; readonly content: string }
  | { readonly property: string; readonly content: string };

// Flat head elements consumed by TanStack Router route head() functions
export interface PageHead {
  readonly meta: Array<MetaTag>;
  readonly links: Array<LinkTag>;
  readonly scripts: Array<JsonLdScript>;
}

export interface SocialImage extends ImageFacts {
  readonly alt: string;
}

// The social facts the head publishes: the page identity plus the card image and article overrides
export interface SocialMetaInput extends PageIdentity {
  readonly image: SocialImage;
  readonly ogType?: "website" | "article";
  readonly articleSection?: ExperienceSection;
}

// The route statuses a TanStack match reports
export type RouteStatus = "pending" | "success" | "error" | "notFound";

// The slice of a TanStack match chain the head resolvers read. `_notFound` is router-private, but
// it is the only signal available when a loader throws notFound()
export type MatchChain = ReadonlyArray<{ readonly loaderData?: unknown; readonly status?: RouteStatus; readonly _notFound?: boolean }>;

// Everything one route's head() hands the shared resolver
export interface RouteHeadSpec<TData> {
  readonly loaderData: TData;
  readonly matches: MatchChain;
  readonly matchStatus: RouteStatus;
  readonly fallbackPath: string;
  readonly build: (loaderData: NonNullable<TData>, localizer: Localizer) => PageHead;
}
