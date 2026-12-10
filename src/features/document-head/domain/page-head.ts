// services, features, and other libraries
import { Array, pipe } from "effect";
import { msg } from "gt-i18n";
import { canonicalLink, twinLink } from "@/domain/links";
import { staticPageAddress, staticPageIdentity } from "@/domain/pages";
import { experiencePageProjection } from "@/features/experience/domain/page-projection";
import { experienceImageAlt, experienceSocialImage } from "@/features/experience/domain/images";
import { pageGraph } from "./page-graphs";
import { siteNodes, structuredDataGraph } from "./structured-data";

// types
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Localized, PageContentByType, PageIdentity, StaticPageType } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { StaticPagePath } from "@/domain/pages";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { PageGraphContent } from "./page-graphs";
import type { MetaTag, PageHead } from "./route-head";

interface SocialImage extends ImageFacts {
  readonly alt: string;
}

interface SocialCard extends Omit<PageIdentity, "canonical"> {
  readonly image: SocialImage;
  readonly openGraphType: "website" | "article";
}

interface PageHeadInput {
  readonly address: PageAddress<string>;
  readonly identity: Localized<PageIdentity>;
  readonly image: SocialImage;
  readonly openGraphType: "website" | "article";
  readonly content: PageGraphContent;
}

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { SITE_LANGUAGES } from "@/domain/language";
import { BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, SITE_NAME } from "@/domain/site";

const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;
const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");

const socialCardMeta = (canonical: string, { title, description, image, language, openGraphType }: SocialCard): ReadonlyArray<MetaTag> => [
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:image", content: image.src },
  { property: "og:image:alt", content: image.alt },
  { property: "og:image:type", content: image.mime },
  { property: "og:image:width", content: `${image.width}` },
  { property: "og:image:height", content: `${image.height}` },
  { property: "og:type", content: openGraphType },
  { property: "og:url", content: canonical },
  { property: "og:site_name", content: SITE_NAME },
  { property: "og:locale", content: OPEN_GRAPH_LOCALES[language] },
  ...pipe(
    SITE_LANGUAGES,
    Array.filter((candidate) => candidate !== language),
    Array.map((candidate) => ({ property: "og:locale:alternate", content: OPEN_GRAPH_LOCALES[candidate] }))
  ),
  // X reads the Open Graph title and description; only card-specific fields need separate tags
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:image", content: image.src },
  { name: "twitter:image:alt", content: image.alt },
];

const buildPageHead = ({ address, identity, image, openGraphType, content }: PageHeadInput): PageHead => ({
  meta: [
    { title: BRANDED_TITLE(identity.title) },
    { name: "description", content: identity.description },
    { name: "robots", content: INDEXABLE_ROBOTS },
    ...socialCardMeta(address.canonical, { ...identity, image, openGraphType }),
    { "script:ld+json": structuredDataGraph([...siteNodes(identity.translate), ...pageGraph({ identity, content })]) },
  ],
  links: [canonicalLink(address.canonical), twinLink(address.twinUrl)],
});

type PageHeadContent = PageContentByType<{
  readonly overview: { readonly experienceList: ExperienceList };
  readonly education: { readonly educationList: EducationList };
  readonly contact: Record<never, never>;
  readonly experience: { readonly experience: Experience };
}>;

type StaticPageHeadContent = Extract<PageHeadContent, { readonly type: StaticPageType }>;

const experiencePageHead = (input: Localized<{ readonly experience: Experience }>): PageHead => {
  const projection = experiencePageProjection(input.experience, input);
  const { experience } = projection;

  return buildPageHead({
    address: projection,
    identity: { ...projection, translate: input.translate },
    image: { ...experienceSocialImage(experience.imageName), alt: experienceImageAlt(projection.title, input.translate) },
    openGraphType: "article",
    content: { type: "experience", experience, screenshot: projection.screenshot },
  });
};

const PAGE_PATH_BY_TYPE = { overview: HOME_PATH, education: EDUCATION_PATH, contact: CONTACT_PATH } as const satisfies Record<StaticPageType, StaticPagePath>;

const staticPageHead = (input: Localized<StaticPageHeadContent>): PageHead => {
  const path = PAGE_PATH_BY_TYPE[input.type];
  const address = staticPageAddress(path);
  const identity = staticPageIdentity(address, input);

  return buildPageHead({
    address,
    identity: { ...identity, translate: input.translate },
    image: { ...GLOBAL_SOCIAL_IMAGE, alt: input.translate(GLOBAL_SOCIAL_IMAGE_ALT) },
    openGraphType: "website",
    content: input,
  });
};

export const pageHead = (input: Localized<PageHeadContent>): PageHead => {
  if (input.type === "experience") return experiencePageHead(input);
  return staticPageHead(input);
};
