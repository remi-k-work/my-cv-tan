// services, features, and other libraries
import { Array, pipe } from "effect";
import { msg } from "gt-i18n";
import { canonicalLink, twinLink } from "@/domain/links";
import { staticPage } from "@/domain/pages";
import { experienceImageAlt, experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { siteNodes } from "@/features/jsonld/domain/nodes";
import { contactGraph, educationGraph, experienceGraph, homeGraph } from "@/features/jsonld/domain/page-graphs";
import { serializeGraph } from "@/features/jsonld/domain/serialize";

// types
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Localized, Localizer, PageIdentity, StaticPagePath, Translate } from "@/domain/models";
import type { StaticPageProjection } from "@/domain/pages";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";
import type { JsonLdNodes } from "@/features/jsonld/domain/models";
import type { MetaTag, PageHead } from "./models";

interface SocialImage extends ImageFacts {
  readonly alt: string;
}

interface SocialCard extends PageIdentity {
  readonly image: SocialImage;
  readonly ogType?: "website" | "article";
  readonly articleSection?: Experience["kind"];
}

interface PageHeadInput {
  readonly card: SocialCard;
  readonly twinPath: string;
  readonly graph: JsonLdNodes;
  readonly translate: Translate;
}

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { SITE_LANGUAGES } from "@/domain/language";
import { AUTHOR_URL, BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, PUBLISHER_URL, SITE_NAME } from "@/domain/site";
import { INDEXABLE_ROBOTS } from "@/lib/http";

const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;
const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");

const globalSocialImage = (translate: Translate): SocialImage => ({ ...GLOBAL_SOCIAL_IMAGE, alt: translate(GLOBAL_SOCIAL_IMAGE_ALT) });

const articleMeta = (articleSection: SocialCard["articleSection"]): ReadonlyArray<MetaTag> => [
  { property: "article:author", content: AUTHOR_URL },
  { property: "article:publisher", content: PUBLISHER_URL },
  ...(articleSection ? [{ property: "article:section", content: articleSection }] : []),
];

const socialCardMeta = ({ title, description, canonical, image, language, ogType = "website", articleSection }: SocialCard): ReadonlyArray<MetaTag> => [
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:image", content: image.src },
  { property: "og:image:alt", content: image.alt },
  { property: "og:image:type", content: image.mime },
  { property: "og:image:width", content: `${image.width}` },
  { property: "og:image:height", content: `${image.height}` },
  { property: "og:type", content: ogType },
  { property: "og:url", content: canonical },
  { property: "og:site_name", content: SITE_NAME },
  { property: "og:locale", content: OPEN_GRAPH_LOCALES[language] },
  ...pipe(
    SITE_LANGUAGES,
    Array.filter((candidate) => candidate !== language),
    Array.map((candidate) => ({ property: "og:locale:alternate", content: OPEN_GRAPH_LOCALES[candidate] }))
  ),
  ...(ogType === "article" ? articleMeta(articleSection) : []),
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:title", content: title },
  { name: "twitter:description", content: description },
  { name: "twitter:image", content: image.src },
  { name: "twitter:image:alt", content: image.alt },
];

const pageHead = ({ card, twinPath, graph, translate }: PageHeadInput): PageHead => ({
  meta: [
    { title: BRANDED_TITLE(card.title) },
    { name: "description", content: card.description },
    { name: "robots", content: INDEXABLE_ROBOTS },
    ...socialCardMeta(card),
  ],
  links: [canonicalLink(card.canonical), twinLink(twinPath)],
  scripts: [serializeGraph([...siteNodes(translate), ...graph])],
});

export const experienceHead = (input: Localized<{ readonly experience: Experience }>): PageHead => {
  const identity = experiencePageIdentity(input.experience, input);

  return pageHead({
    card: {
      ...identity,
      image: { ...identity.screenshot, alt: experienceImageAlt(identity.title, input) },
      ogType: "article",
      articleSection: identity.experience.kind,
    },
    twinPath: identity.twinPath,
    graph: experienceGraph({ ...identity, translate: input.translate }),
    translate: input.translate,
  });
};

const staticPageHead = (localizer: Localizer, path: StaticPagePath, graph: (copy: Localized<StaticPageProjection>) => JsonLdNodes): PageHead => {
  const copy = staticPage(path, localizer);

  return pageHead({
    card: { ...copy, image: globalSocialImage(localizer.translate) },
    twinPath: copy.twinPath,
    graph: graph({ ...copy, ...localizer }),
    translate: localizer.translate,
  });
};

export const homeHead = (input: Localizer & { readonly experienceList: ExperienceList }): PageHead =>
  staticPageHead(input, HOME_PATH, (copy) => homeGraph({ ...copy, experienceList: input.experienceList }));

export const educationHead = (input: Localizer & { readonly educationList: EducationList }): PageHead =>
  staticPageHead(input, EDUCATION_PATH, (copy) => educationGraph({ ...copy, educationList: input.educationList }));

export const contactHead = (input: Localizer): PageHead => staticPageHead(input, CONTACT_PATH, contactGraph);
