// services, features, and other libraries
import { Array } from "effect";
import { msg } from "gt-i18n";
import { canonicalLink } from "@/domain/links";
import { absoluteUrl } from "@/domain/urls";
import { staticPageIdentity } from "@/domain/pages";
import { experiencePageProjection } from "@/features/experience/domain/page-projection";
import { pageGraph } from "./page-graphs";

// types
import type { SiteLanguage } from "@/domain/language";
import type { LinkTag } from "@/domain/links";
import type { Localizer, PageIdentity } from "@/domain/models";
import type { ExperiencePageMetadata } from "@/features/experience/domain/models";
import type { PageHeadInput } from "./page-content";
import type { JsonLdObject } from "./page-graphs";
import type { RobotsDirective } from "@/domain/indexing";

export type MetaTag =
  | { readonly charSet: "utf-8" }
  | { readonly title: string }
  | { readonly name: string; readonly content: string }
  | { readonly property: string; readonly content: string }
  | { readonly "script:ld+json": JsonLdObject };

// Flat head elements consumed by TanStack Router route head() functions
export interface PageHead {
  readonly meta: ReadonlyArray<MetaTag>;
  readonly links: ReadonlyArray<LinkTag>;
}

// constants
import { MARKDOWN_MEDIA_TYPE } from "@/domain/links";
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { BRANDED_TITLE, HOME_URL, SITE_NAME, SOCIAL_IMAGE_SIZE } from "@/domain/site";

// Every HTML page advertises the single English Twin, whatever language the page serves
// hreflang belongs on distinct localized HTML URLs, not on this alternate media type
const twinLink = (href: string): LinkTag => ({ rel: "alternate", type: MARKDOWN_MEDIA_TYPE, href });

// The three identity tags every head publishes; only the robots directive differs between the root, fallback and indexable heads
export const identityMeta = (title: string, description: string, robots: RobotsDirective): ReadonlyArray<MetaTag> => [
  { title: BRANDED_TITLE(title) },
  { name: "description", content: description },
  { name: "robots", content: robots },
];

// The default Social card image every Static page publishes; an Experience publishes its own screenshot card
export const GLOBAL_SOCIAL_IMAGE = { src: absoluteUrl("/opengraph-image.jpg"), mime: "image/jpeg", ...SOCIAL_IMAGE_SIZE } as const;

const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");
const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;
const OPEN_GRAPH_ALTERNATES = {
  en: [{ property: "og:locale:alternate", content: OPEN_GRAPH_LOCALES.pl }],
  pl: [{ property: "og:locale:alternate", content: OPEN_GRAPH_LOCALES.en }],
} as const satisfies Record<SiteLanguage, ReadonlyArray<MetaTag>>;

const socialImage = (metadata: ExperiencePageMetadata | undefined, { translate }: Localizer) =>
  metadata === undefined ? { ...GLOBAL_SOCIAL_IMAGE, alt: translate(GLOBAL_SOCIAL_IMAGE_ALT) } : { ...metadata.socialImage, alt: metadata.imageAlt };

// Article details apply only to Experience pages; a Static page remains a website in the social graph
const articleMeta = (metadata: ExperiencePageMetadata | undefined): ReadonlyArray<MetaTag> =>
  metadata === undefined
    ? []
    : [
        { property: "article:author", content: HOME_URL },
        ...Array.map(metadata.keywords, (keyword): MetaTag => ({ property: "article:tag", content: keyword })),
      ];

const socialCardMeta = (identity: PageIdentity, localizer: Localizer, metadata: ExperiencePageMetadata | undefined): ReadonlyArray<MetaTag> => {
  const image = socialImage(metadata, localizer);

  return [
    { property: "og:title", content: identity.title },
    { property: "og:description", content: identity.description },
    { property: "og:image", content: image.src },
    { property: "og:image:alt", content: image.alt },
    { property: "og:image:type", content: image.mime },
    { property: "og:image:width", content: `${image.width}` },
    { property: "og:image:height", content: `${image.height}` },
    { property: "og:type", content: metadata === undefined ? "website" : "article" },
    { property: "og:url", content: identity.canonical },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: OPEN_GRAPH_LOCALES[identity.language] },
    ...OPEN_GRAPH_ALTERNATES[identity.language],
    ...articleMeta(metadata),
    // X inherits the shared identity and image from Open Graph; only its non-inherited fields need explicit tags
    { name: "twitter:card", content: "summary_large_image" },
  ];
};

const headFromIdentity = (input: PageHeadInput, identity: PageIdentity, localizer: Localizer, metadata?: ExperiencePageMetadata): PageHead => ({
  meta: [
    ...identityMeta(identity.title, identity.description, INDEXABLE_ROBOTS),
    ...socialCardMeta(identity, localizer, metadata),
    {
      "script:ld+json": pageGraph({ ...localizer, ...identity }, input, metadata),
    },
  ],
  links: [canonicalLink(input.address.canonical), twinLink(input.address.twinUrl)],
});

export const pageHead = (input: PageHeadInput, localizer: Localizer): PageHead => {
  // The pair narrows the Page content and the Page address together, so each arm reads its own route-owned address
  if (input.type === "experience") {
    const projection = experiencePageProjection(input.experience, localizer, input.address);
    return headFromIdentity(input, projection, localizer, projection);
  }

  return headFromIdentity(input, staticPageIdentity(input.address, localizer), localizer);
};
