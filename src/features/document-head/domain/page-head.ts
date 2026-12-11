// services, features, and other libraries
import { Array, pipe } from "effect";
import { msg } from "gt-i18n";
import { canonicalLink } from "@/domain/links";
import { staticPageIdentity } from "@/domain/pages";
import { experiencePageIdentity } from "@/features/experience/domain/page-projection";
import { experienceImageAlt, experienceSocialImage } from "@/features/experience/domain/images";
import { pageGraph } from "./page-graphs";

// types
import type { LinkTag } from "@/domain/links";
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Localizer, PageIdentity } from "@/domain/models";
import type { PageHeadInput } from "./page-content";
import type { JsonLdObject } from "./structured-data";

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

interface SocialImage extends ImageFacts {
  readonly alt: string;
}

// constants
import { MARKDOWN_MEDIA_TYPE } from "@/domain/links";
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import type { RobotsDirective } from "@/domain/indexing";
import { SITE_LANGUAGES } from "@/domain/language";
import { BRANDED_TITLE, SITE_NAME, SOCIAL_IMAGE_SIZE } from "@/domain/site";
import { absoluteUrl } from "@/domain/urls";

// The default Social card image every Static page publishes; an Experience publishes its own screenshot card
export const GLOBAL_SOCIAL_IMAGE = { src: absoluteUrl("/opengraph-image.jpg"), mime: "image/jpeg", ...SOCIAL_IMAGE_SIZE } as const;

// Every HTML page advertises the single English Twin, whatever language the page serves;
// hreflang belongs on distinct localized HTML URLs, not on this alternate media type
const twinLink = (href: string): LinkTag => ({ rel: "alternate", type: MARKDOWN_MEDIA_TYPE, href });

// The three identity tags every head publishes; only the robots directive differs between the root, fallback and indexable heads
export const identityMeta = (title: string, description: string, robots: RobotsDirective): ReadonlyArray<MetaTag> => [
  { title: BRANDED_TITLE(title) },
  { name: "description", content: description },
  { name: "robots", content: robots },
];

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

export const pageHead = (input: PageHeadInput, localizer: Localizer): PageHead => {
  // The pair narrows the Page content and the Page address together, so the static arm reads its own path literal
  const identity =
    input.type === "experience" ? experiencePageIdentity(input.address, input.experience, localizer) : staticPageIdentity(input.address, localizer);
  const image: SocialImage =
    input.type === "experience"
      ? { ...experienceSocialImage(input.experience.imageName), alt: experienceImageAlt(identity.title, localizer.translate) }
      : { ...GLOBAL_SOCIAL_IMAGE, alt: localizer.translate(GLOBAL_SOCIAL_IMAGE_ALT) };

  return {
    meta: [
      ...identityMeta(identity.title, identity.description, INDEXABLE_ROBOTS),
      ...socialCardMeta(identity, image, input.type === "experience" ? "article" : "website"),
      {
        "script:ld+json": pageGraph({ ...localizer, ...identity }, input),
      },
    ],
    links: [canonicalLink(input.address.canonical), twinLink(input.address.twinUrl)],
  };
};
