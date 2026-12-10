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
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Localized, Localizer, PageIdentity } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { StaticPagePath } from "@/domain/pages";
import type { PageContent } from "./models";
import type { MetaTag, PageHead } from "./route-head";

interface SocialImage extends ImageFacts {
  readonly alt: string;
}

interface PageHeadAssembly {
  readonly address: PageAddress<string>;
  readonly identity: Localized<PageIdentity>;
  readonly image: SocialImage;
  readonly openGraphType: "website" | "article";
  readonly content: PageContent;
}

// constants
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { SITE_LANGUAGES } from "@/domain/language";
import { BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, SITE_NAME } from "@/domain/site";

const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;
const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");

const socialCardMeta = ({ address, identity, image, openGraphType }: Omit<PageHeadAssembly, "content">): ReadonlyArray<MetaTag> => [
  { property: "og:title", content: identity.title },
  { property: "og:description", content: identity.description },
  { property: "og:image", content: image.src },
  { property: "og:image:alt", content: image.alt },
  { property: "og:image:type", content: image.mime },
  { property: "og:image:width", content: `${image.width}` },
  { property: "og:image:height", content: `${image.height}` },
  { property: "og:type", content: openGraphType },
  { property: "og:url", content: address.canonical },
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

const buildPageHead = ({ address, identity, image, openGraphType, content }: PageHeadAssembly): PageHead => ({
  meta: [
    { title: BRANDED_TITLE(identity.title) },
    { name: "description", content: identity.description },
    { name: "robots", content: INDEXABLE_ROBOTS },
    ...socialCardMeta({ address, identity, image, openGraphType }),
    { "script:ld+json": structuredDataGraph([...siteNodes(identity.translate), ...pageGraph({ identity, content })]) },
  ],
  links: [canonicalLink(address.canonical), twinLink(address.twinUrl)],
});

export const pageHead = (content: PageContent, localizer: Localizer, address: PageAddress<string>): PageHead => {
  // Static routes construct their address through staticPageAddress; the Experience arm owns every other path.
  const pageIdentity =
    content.type === "experience"
      ? experiencePageIdentity(address, content.experience, localizer)
      : staticPageIdentity(address as PageAddress<StaticPagePath>, localizer);
  const identity = { ...pageIdentity, translate: localizer.translate };
  const image: SocialImage =
    content.type === "experience"
      ? { ...experienceSocialImage(content.experience.imageName), alt: experienceImageAlt(identity.title, localizer.translate) }
      : { ...GLOBAL_SOCIAL_IMAGE, alt: localizer.translate(GLOBAL_SOCIAL_IMAGE_ALT) };

  return buildPageHead({
    address,
    identity,
    image,
    openGraphType: content.type === "experience" ? "article" : "website",
    content,
  });
};
