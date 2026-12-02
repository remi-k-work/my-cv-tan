// services, features, and other libraries
import { Array, Option, pipe } from "effect";
import { msg } from "gt-i18n";
import { experienceImageAlt, experiencePageIdentity, experienceSection } from "@/features/experience/domain/page-identity";
import { jsonLdGraph } from "@/features/jsonld/domain/serialize";
import { contactJsonLd, educationJsonLd, experienceJsonLd, homeJsonLd } from "@/features/jsonld/domain/page-graphs";
import { staticPage } from "@/domain/pages";
import { canonicalLink, twinLink } from "@/domain/links";
import { siteNodes } from "@/features/jsonld/domain/nodes";

// types
import type { JsonLdNodes } from "@/features/jsonld/domain/models";
import type { MetaTag, PageHead } from "./models";
import type { StaticPageProjection } from "@/domain/pages";
import type { ImageFacts, PageIdentity, PagePath, Translate, Localized, Localizer } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList, ExperienceSection } from "@/features/experience/domain/models";
import type { SiteLanguage } from "@/domain/language";

interface PageHeadSpec {
  readonly social: SocialMetaInput;
  readonly twinPath: string;
  readonly graph: JsonLdNodes;
  readonly localizer: Localizer;
}

interface SocialImage extends ImageFacts {
  readonly alt: string;
}

// The social facts the head publishes: the page identity plus the card image and article overrides
interface SocialMetaInput extends PageIdentity {
  readonly image: SocialImage;
  readonly ogType?: "website" | "article";
  readonly articleSection?: ExperienceSection;
}

// constants
import { INDEXABLE_ROBOTS } from "@/lib/http";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { AUTHOR_URL, BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, PUBLISHER_URL, SITE_NAME } from "@/domain/site";
import { SITE_LANGUAGES } from "@/domain/language";

// Open Graph locale identifiers are not the site's language codes (en -> en_US)
const OPEN_GRAPH_LOCALES = { en: "en_US", pl: "pl_PL" } as const satisfies Record<SiteLanguage, string>;

// One English source; the dictionary decides how each language describes the same collage
const GLOBAL_SOCIAL_IMAGE_ALT = msg("Portfolio collage showing web development skills and project screenshots");

const globalSocialImage = (translate: Translate): SocialImage => ({ ...GLOBAL_SOCIAL_IMAGE, alt: translate(GLOBAL_SOCIAL_IMAGE_ALT) });

const articleTags = (ogType: "website" | "article", articleSection: SocialMetaInput["articleSection"]): ReadonlyArray<MetaTag> =>
  ogType === "website"
    ? []
    : [
        { property: "article:author", content: AUTHOR_URL },
        { property: "article:publisher", content: PUBLISHER_URL },
        ...(articleSection ? [{ property: "article:section", content: articleSection }] : []),
      ];

const socialMeta = ({ title, description, canonical, image, language, ogType = "website", articleSection }: SocialMetaInput): ReadonlyArray<MetaTag> => [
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
  ...articleTags(ogType, articleSection),
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:title", content: title },
  { name: "twitter:description", content: description },
  { name: "twitter:image", content: image.src },
  { name: "twitter:image:alt", content: image.alt },
];

// The caller's one Localizer feeds both the site entities and the page graph
const pageHead = ({ social, twinPath, graph, localizer }: PageHeadSpec): PageHead => ({
  meta: [
    { title: BRANDED_TITLE(social.title) },
    { name: "description", content: social.description },
    { name: "robots", content: INDEXABLE_ROBOTS },
    ...socialMeta(social),
  ],
  links: [canonicalLink(social.canonical), twinLink(twinPath)],
  scripts: [jsonLdGraph([...siteNodes(localizer.translate), ...graph])],
});

const experienceCardImage = (title: string, image: Option.Option<ImageFacts>, localizer: Localizer): SocialImage =>
  Option.match(image, {
    onNone: () => globalSocialImage(localizer.translate),
    onSome: (screenshot) => ({
      ...screenshot,
      alt: experienceImageAlt(title, localizer),
    }),
  });

export const experienceHead = (input: Localized<{ readonly experience: Experience }>): PageHead => {
  const identity = experiencePageIdentity(input.experience, input);

  return pageHead({
    social: {
      title: identity.title,
      description: identity.description,
      canonical: identity.canonical,
      image: experienceCardImage(identity.title, identity.screenshot, input),
      language: identity.language,
      ogType: "article",
      articleSection: experienceSection(identity.experience),
    },
    twinPath: identity.twinPath,
    graph: experienceJsonLd({ ...identity, translate: input.translate }),
    localizer: input,
  });
};

// Resolves the page's copy once, then derives its graph from that same copy
const staticPageHead = (localizer: Localizer, path: PagePath, graph: (copy: StaticPageProjection, translate: Translate) => JsonLdNodes): PageHead => {
  const copy = staticPage(path, localizer);

  return pageHead({
    social: {
      title: copy.title,
      description: copy.description,
      canonical: copy.canonical,
      image: globalSocialImage(localizer.translate),
      language: copy.language,
    },
    twinPath: copy.twinPath,
    graph: graph(copy, localizer.translate),
    localizer,
  });
};

export const homeHead = (input: Localizer & { readonly experienceList: ExperienceList }): PageHead =>
  staticPageHead(input, HOME_PATH, (copy, translate) => homeJsonLd({ ...copy, translate, experienceList: input.experienceList }));

export const educationHead = (input: Localizer & { readonly educationList: EducationList }): PageHead =>
  staticPageHead(input, EDUCATION_PATH, (copy, translate) => educationJsonLd({ ...copy, translate, educationList: input.educationList }));

export const contactHead = (input: Localizer): PageHead => staticPageHead(input, CONTACT_PATH, (copy, translate) => contactJsonLd({ ...copy, translate }));
