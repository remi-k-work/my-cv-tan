// services, features, and other libraries
import { Array, pipe } from "effect";
import { msg } from "gt-i18n";
import { canonicalLink, twinLink } from "@/domain/links";
import { staticPageIdentity } from "@/domain/pages";
import { experiencePageIdentity } from "@/features/experience/domain/page-projection";
import { experienceImageAlt, experienceSocialImage } from "@/features/experience/domain/images";
import { pageGraph } from "./page-graphs";
import { siteNodes, structuredDataGraph } from "./structured-data";

// types
import type { LinkTag } from "@/domain/links";
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Localizer, PageIdentity } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { StaticPagePath, StaticPageTypeOfPath } from "@/domain/pages";
import type { PageContent } from "./page-content";
import type { JsonLdObject } from "./structured-data";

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

interface SocialImage extends ImageFacts {
  readonly alt: string;
}

// constants
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { SITE_LANGUAGES } from "@/domain/language";
import { BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, SITE_NAME } from "@/domain/site";

const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;
const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");

const socialCardMeta = (identity: PageIdentity, image: SocialImage, openGraphType: "website" | "article"): ReadonlyArray<MetaTag> => [
  { property: "og:title", content: identity.title },
  { property: "og:description", content: identity.description },
  { property: "og:image", content: image.src },
  { property: "og:image:alt", content: image.alt },
  { property: "og:image:type", content: image.mime },
  { property: "og:image:width", content: `${image.width}` },
  { property: "og:image:height", content: `${image.height}` },
  { property: "og:type", content: openGraphType },
  { property: "og:url", content: identity.canonical },
  { property: "og:site_name", content: SITE_NAME },
  { property: "og:locale", content: OPEN_GRAPH_LOCALES[identity.language] },
  ...pipe(
    SITE_LANGUAGES,
    Array.filter((candidate) => candidate !== identity.language),
    Array.map((candidate) => ({ property: "og:locale:alternate", content: OPEN_GRAPH_LOCALES[candidate] }))
  ),
  // X reads the Open Graph title and description; only card-specific fields need separate tags
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:image", content: image.src },
  { name: "twitter:image:alt", content: image.alt },
];

// Static content and its route-owned address share one path literal; Experience content keeps the route's address
export type PageAddressFor<Content extends PageContent> = Content extends { readonly type: "experience" }
  ? PageAddress
  : {
      [Path in StaticPagePath]: Content extends { readonly type: StaticPageTypeOfPath<Path> } ? PageAddress<Path> : never;
    }[StaticPagePath];

export const pageHead = <Content extends PageContent>(content: Content, localizer: Localizer, address: PageAddressFor<Content>): PageHead => {
  // The generic pairs static content with its address at every caller; the index route's Experience arm owns every other path
  const identity =
    content.type === "experience"
      ? experiencePageIdentity(address, content.experience, localizer)
      : staticPageIdentity(address as PageAddress<StaticPagePath>, localizer);
  const image: SocialImage =
    content.type === "experience"
      ? { ...experienceSocialImage(content.experience.imageName), alt: experienceImageAlt(identity.title, localizer.translate) }
      : { ...GLOBAL_SOCIAL_IMAGE, alt: localizer.translate(GLOBAL_SOCIAL_IMAGE_ALT) };

  return {
    meta: [
      { title: BRANDED_TITLE(identity.title) },
      { name: "description", content: identity.description },
      { name: "robots", content: INDEXABLE_ROBOTS },
      ...socialCardMeta(identity, image, content.type === "experience" ? "article" : "website"),
      {
        "script:ld+json": structuredDataGraph([...siteNodes(localizer.translate), ...pageGraph({ ...localizer, ...identity }, content)]),
      },
    ],
    links: [canonicalLink(address.canonical), twinLink(address.twinUrl)],
  };
};
