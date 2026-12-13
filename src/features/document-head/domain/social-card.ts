// services, features, and other libraries
import { Array } from "effect";
import { msg } from "gt-i18n";
import { absoluteUrl } from "@/domain/urls";
import { experienceKeywords } from "@/features/experience/domain/helpers";
import { experienceImageAlt, experienceSocialImage } from "@/features/experience/domain/images";

// types
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Localizer, PageIdentity } from "@/domain/models";
import type { PageHeadInput } from "./page-content";
import type { MetaTag } from "./page-head";

// constants
import { HOME_URL, SITE_NAME, SOCIAL_IMAGE_SIZE } from "@/domain/site";

interface SocialImage extends ImageFacts {
  readonly alt: string;
}

// The default Social card image every Static page publishes; an Experience publishes its own screenshot card
export const GLOBAL_SOCIAL_IMAGE = { src: absoluteUrl("/opengraph-image.jpg"), mime: "image/jpeg", ...SOCIAL_IMAGE_SIZE } as const;

const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");
const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;
const OPEN_GRAPH_ALTERNATES = {
  en: [{ property: "og:locale:alternate", content: OPEN_GRAPH_LOCALES.pl }],
  pl: [{ property: "og:locale:alternate", content: OPEN_GRAPH_LOCALES.en }],
} as const satisfies Record<SiteLanguage, ReadonlyArray<MetaTag>>;

const socialImage = (input: PageHeadInput, identity: PageIdentity, { translate }: Localizer): SocialImage =>
  input.type === "experience"
    ? { ...experienceSocialImage(input.experience.imageName), alt: experienceImageAlt(identity.title, translate) }
    : { ...GLOBAL_SOCIAL_IMAGE, alt: translate(GLOBAL_SOCIAL_IMAGE_ALT) };

// Article details apply only to Experience pages; a Static page remains a website in the social graph
const articleMeta = (input: PageHeadInput): ReadonlyArray<MetaTag> =>
  input.type === "experience"
    ? [
        { property: "article:author", content: HOME_URL },
        ...Array.map(experienceKeywords(input.experience), (keyword): MetaTag => ({ property: "article:tag", content: keyword })),
      ]
    : [];

export const socialCardMeta = (input: PageHeadInput, identity: PageIdentity, localizer: Localizer): ReadonlyArray<MetaTag> => {
  const image = socialImage(input, identity, localizer);

  return [
    { property: "og:title", content: identity.title },
    { property: "og:description", content: identity.description },
    { property: "og:image", content: image.src },
    { property: "og:image:alt", content: image.alt },
    { property: "og:image:type", content: image.mime },
    { property: "og:image:width", content: `${image.width}` },
    { property: "og:image:height", content: `${image.height}` },
    { property: "og:type", content: input.type === "experience" ? "article" : "website" },
    { property: "og:url", content: identity.canonical },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: OPEN_GRAPH_LOCALES[identity.language] },
    ...OPEN_GRAPH_ALTERNATES[identity.language],
    ...articleMeta(input),
    // X inherits the shared identity and image from Open Graph; only its non-inherited fields need explicit tags
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image:alt", content: image.alt },
  ];
};
