// services, features, and other libraries
import { Array } from "effect";
import { msg } from "gt-i18n";
import { canonicalLink } from "@/domain/links";
import { absoluteUrl } from "@/domain/urls";
import { staticPageIdentity } from "@/domain/pages";
import { experiencePageProjection, experiencePageReference } from "@/features/experience/domain/page-projection";
import { pageGraph } from "./page-graphs";

// types
import type { SiteLanguage } from "@/domain/language";
import type { LinkTag } from "@/domain/links";
import type { ImageFacts, Localizer, PageIdentity } from "@/domain/models";
import type { ExperiencePageMetadata } from "@/features/experience/domain/models";
import type { PageHeadInput } from "./page-content";
import type { JsonLdObject } from "./json-ld";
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

export const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");
const OPEN_GRAPH_LOCALES = {
  en: { current: "en_US", alternate: { property: "og:locale:alternate", content: "pl_PL" } },
  pl: { current: "pl_PL", alternate: { property: "og:locale:alternate", content: "en_US" } },
} as const satisfies Record<SiteLanguage, { readonly current: string; readonly alternate: MetaTag }>;

const socialImageMeta = (image: ImageFacts, imageAlt: string): ReadonlyArray<MetaTag> => [
  { property: "og:image", content: image.src },
  { property: "og:image:alt", content: imageAlt },
  { property: "og:image:type", content: image.mime },
  { property: "og:image:width", content: `${image.width}` },
  { property: "og:image:height", content: `${image.height}` },
];

const socialCardMeta = ({ translate }: Localizer) => {
  let defaultImageMeta: ReadonlyArray<MetaTag> | undefined;

  return (identity: PageIdentity, metadata: ExperiencePageMetadata | undefined): ReadonlyArray<MetaTag> => {
    const imageMeta =
      metadata === undefined
        ? (defaultImageMeta ??= socialImageMeta(GLOBAL_SOCIAL_IMAGE, translate(GLOBAL_SOCIAL_IMAGE_ALT)))
        : socialImageMeta(metadata.socialImage, metadata.imageAlt);
    const locale = OPEN_GRAPH_LOCALES[identity.language];

    return [
      { property: "og:title", content: identity.title },
      { property: "og:description", content: identity.description },
      ...imageMeta,
      { property: "og:type", content: metadata === undefined ? "website" : "article" },
      { property: "og:url", content: identity.canonical },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: locale.current },
      locale.alternate,
      // Article details apply only to Experience pages; a Static page remains a website in the social graph
      ...(metadata === undefined
        ? []
        : [
            { property: "article:author", content: HOME_URL },
            ...Array.map(metadata.keywords, (keyword): MetaTag => ({ property: "article:tag", content: keyword })),
          ]),
      // X inherits the shared identity and image from Open Graph; only its non-inherited fields need explicit tags
      { name: "twitter:card", content: "summary_large_image" },
    ];
  };
};

export const pageHead = (localizer: Localizer) => {
  const graph = pageGraph(localizer);
  const socialMeta = socialCardMeta(localizer);
  const headFromIdentity = (
    address: PageHeadInput["address"],
    identity: PageIdentity,
    document: JsonLdObject,
    metadata?: ExperiencePageMetadata
  ): PageHead => ({
    meta: [...identityMeta(identity.title, identity.description, INDEXABLE_ROBOTS), ...socialMeta(identity, metadata), { "script:ld+json": document }],
    links: [canonicalLink(address.canonical), twinLink(address.twinUrl)],
  });

  return (input: PageHeadInput): PageHead => {
    // The pair narrows the Page content and the Page address together, so each arm reads its own route-owned address
    if (input.type === "experience") {
      const reference = experiencePageReference(input.experience, localizer, input.address);
      const projection = experiencePageProjection(input.experience, localizer, reference);
      return headFromIdentity(input.address, projection, graph({ ...input, identity: projection }), projection);
    }

    const identity = staticPageIdentity(input.address, localizer);
    return headFromIdentity(input.address, identity, graph({ ...input, identity }));
  };
};
