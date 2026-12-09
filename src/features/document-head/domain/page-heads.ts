// services, features, and other libraries
import { Array, pipe } from "effect";
import { msg } from "gt-i18n";
import { canonicalLink, twinLink } from "@/domain/links";
import { staticPageAddress, staticPageIdentity } from "@/domain/pages";
import { experiencePageProjection } from "@/features/experience/domain/page-identity";
import { experienceImageAlt, experienceSocialImage } from "@/features/experience/domain/images";
import { pageGraph } from "@/features/jsonld/domain/page-graphs";
import { siteNodes, structuredDataGraph } from "@/features/jsonld/domain/structured-data";

// types
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Localized, Localizer, PageContentByType, PageIdentity, StaticPageType, Translate } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { StaticPagePath } from "@/domain/pages";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { JsonLdNodes } from "@/features/jsonld/domain/structured-data";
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
  readonly card: SocialCard;
  readonly graph: JsonLdNodes;
  readonly translate: Translate;
}

const socialCard = (
  { title, description, language }: Pick<PageIdentity, "title" | "description" | "language">,
  image: SocialImage,
  openGraphType: SocialCard["openGraphType"]
): SocialCard => ({ title, description, language, image, openGraphType });

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { SITE_LANGUAGES } from "@/domain/language";
import { BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, SITE_NAME } from "@/domain/site";

const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;
const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");

const socialCardMeta = (address: PageAddress<string>, { title, description, image, language, openGraphType }: SocialCard): ReadonlyArray<MetaTag> => [
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:image", content: image.src },
  { property: "og:image:alt", content: image.alt },
  { property: "og:image:type", content: image.mime },
  { property: "og:image:width", content: `${image.width}` },
  { property: "og:image:height", content: `${image.height}` },
  { property: "og:type", content: openGraphType },
  { property: "og:url", content: address.canonical },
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

const buildPageHead = ({ address, card, graph, translate }: PageHeadInput): PageHead => ({
  meta: [
    { title: BRANDED_TITLE(card.title) },
    { name: "description", content: card.description },
    { name: "robots", content: INDEXABLE_ROBOTS },
    ...socialCardMeta(address, card),
    { "script:ld+json": structuredDataGraph([...siteNodes(translate), ...graph]) },
  ],
  links: [canonicalLink(address.canonical), twinLink(address.twinUrl)],
});

export type PageHeadPage = PageContentByType<{
  readonly overview: { readonly experienceList: ExperienceList };
  readonly education: { readonly educationList: EducationList };
  readonly contact: Record<never, never>;
  readonly experience: { readonly experience: Experience };
}>;

type StaticPageHeadContent = Extract<PageHeadPage, { readonly type: StaticPageType }>;

const experiencePageHead = (input: Localized<{ readonly experience: Experience }>): PageHead => {
  const projection = experiencePageProjection(input.experience, input);

  return buildPageHead({
    address: projection,
    card: socialCard(
      projection,
      { ...experienceSocialImage(input.experience.imageName), alt: experienceImageAlt(projection.title, input.translate) },
      "article"
    ),
    graph: pageGraph({
      identity: { ...projection, translate: input.translate },
      content: { type: "experience", experience: input.experience, screenshot: projection.screenshot },
    }),
    translate: input.translate,
  });
};

const staticPageHead = (localizer: Localizer, path: StaticPagePath, content: StaticPageHeadContent): PageHead => {
  const identity = staticPageIdentity(path, localizer);

  return buildPageHead({
    address: staticPageAddress(path),
    card: socialCard(identity, { ...GLOBAL_SOCIAL_IMAGE, alt: localizer.translate(GLOBAL_SOCIAL_IMAGE_ALT) }, "website"),
    graph: pageGraph({ identity: { ...identity, ...localizer }, content }),
    translate: localizer.translate,
  });
};

export const pageHead = (input: Localized<PageHeadPage>): PageHead => {
  switch (input.type) {
    case "overview":
      return staticPageHead(input, HOME_PATH, { type: "overview", experienceList: input.experienceList });
    case "education":
      return staticPageHead(input, EDUCATION_PATH, { type: "education", educationList: input.educationList });
    case "contact":
      return staticPageHead(input, CONTACT_PATH, { type: "contact" });
    case "experience":
      return experiencePageHead(input);
  }
};
