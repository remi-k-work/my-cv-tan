// types
import type { LinkTag } from "@/domain/link-header";
import type { Localizer } from "@/domain/models";
import type { JsonLdObject } from "@/features/jsonld/domain/models";

export type MetaTag =
  | { readonly charSet: "utf-8" }
  | { readonly title: string }
  | { readonly name: string; readonly content: string }
  | { readonly property: string; readonly content: string }
  | { readonly "script:ld+json": JsonLdObject };

// Flat head elements consumed by TanStack Router route head() functions
export interface PageHead {
  readonly meta: Array<MetaTag>;
  readonly links: Array<LinkTag>;
}

// The route statuses a TanStack match reports
export type RouteStatus = "pending" | "success" | "error" | "notFound";

// The slice of a TanStack match chain the head resolvers read; SSR can expose the router-private
// `_notFound` flag before the public match status reaches the render boundary
export type MatchChain = ReadonlyArray<{ readonly loaderData?: unknown; readonly status?: RouteStatus; readonly _notFound?: boolean }>;

// The route state and Page-head builder handed to the shared Route-head resolver
export interface RouteHeadSpec<TData> {
  readonly loaderData: TData;
  readonly matches: MatchChain;
  readonly pagePath: string;
  readonly build: (loaderData: NonNullable<TData>, localizer: Localizer) => PageHead;
}
