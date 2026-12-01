// types
import type { JsonLdScript } from "@/features/jsonld/models";
import type { LinkTag } from "@/domain/links";
import type { ImageFacts, PageIdentity } from "@/domain/models";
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
