// services, features, and other libraries
import { Option } from "effect";
import { experienceImageAlt, experienceSection, experienceSeo } from "@/features/experience/domain/seo";
import { jsonLdGraph } from "@/features/jsonld/domain/serialize";
import { contactJsonLd, educationJsonLd, experienceJsonLd, homeJsonLd } from "@/features/jsonld/domain/page-graphs";
import { globalSocialImage, socialMeta } from "./social";
import { staticPageCopy } from "@/domain/pages";
import { canonicalLink, markdownRepresentationLink } from "@/domain/links";
import { siteNodes } from "@/features/jsonld/domain/site-nodes";

// types
import type { JsonLdNodes } from "@/features/jsonld/domain/models";
import type { PageHead, SocialImage, SocialMetaInput } from "./models";
import type { StaticPageCopy } from "@/domain/pages";
import type { ImageFacts, PagePath, Translate, Translation } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceIdentityInput, ExperienceList } from "@/features/experience/domain/models";

// The ingredients of one indexable page head: its social facts, its Markdown twin and its graph
interface PageHeadSpec {
  readonly social: SocialMetaInput;
  readonly markdownPath: string;
  readonly graph: JsonLdNodes;
  readonly translation: Translation;
}

// constants
import { INDEXABLE_ROBOTS } from "@/domain/http";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { BRANDED_TITLE } from "@/domain/site";

// The shared layout never resolves a translator; the caller's one Translation feeds both the site
// entities and the page graph, so one head carries one language throughout
const pageHead = ({ social, markdownPath, graph, translation }: PageHeadSpec): PageHead => ({
  meta: [
    { title: BRANDED_TITLE(social.title) },
    { name: "description", content: social.description },
    { name: "robots", content: INDEXABLE_ROBOTS },
    ...socialMeta(social),
  ],
  // The canonical leads, then the single English Markdown twin; the negotiated HTML URL stays canonical
  links: [canonicalLink(social.canonical), markdownRepresentationLink(markdownPath)],
  scripts: [jsonLdGraph([...siteNodes(translation.translate), ...graph])],
});

const experienceCardImage = (title: string, image: Option.Option<ImageFacts>, translate: Translate): SocialImage =>
  Option.match(image, {
    onNone: () => globalSocialImage(translate),
    onSome: (screenshot) => ({
      ...screenshot,
      alt: experienceImageAlt(title, translate),
    }),
  });

export const experienceHead = (input: ExperienceIdentityInput): PageHead => {
  const seo = experienceSeo(input);

  return pageHead({
    social: {
      title: seo.title,
      description: seo.description,
      canonical: seo.canonical,
      image: experienceCardImage(seo.title, seo.screenshot, input.translate),
      preferredLanguage: seo.preferredLanguage,
      ogType: "article",
      articleSection: experienceSection(seo.experience),
    },
    markdownPath: seo.markdownPath,
    graph: experienceJsonLd({ ...seo, translate: input.translate }),
    translation: input,
  });
};

// Resolves the page's copy once, then derives its graph from that same copy, so the head and the
// graph can never name different descriptions, languages or canonical URLs
const staticPageHead = (
  translation: Translation,
  path: PagePath,
  graph: (copy: StaticPageCopy, translate: Translate) => JsonLdNodes
): PageHead => {
  const copy = staticPageCopy(path, translation);

  return pageHead({
    social: {
      title: copy.title,
      description: copy.description,
      canonical: copy.canonical,
      image: globalSocialImage(translation.translate),
      preferredLanguage: copy.preferredLanguage,
    },
    markdownPath: copy.mdHref,
    graph: graph(copy, translation.translate),
    translation,
  });
};

export const homeHead = (input: Translation & { readonly experienceList: ExperienceList }): PageHead =>
  staticPageHead(input, HOME_PATH, (copy, translate) => homeJsonLd({ ...copy, translate, experienceList: input.experienceList }));

export const educationHead = (input: Translation & { readonly educationList: EducationList }): PageHead =>
  staticPageHead(input, EDUCATION_PATH, (copy, translate) => educationJsonLd({ ...copy, translate, educationList: input.educationList }));

export const contactHead = (input: Translation): PageHead =>
  staticPageHead(input, CONTACT_PATH, (copy, translate) => contactJsonLd({ ...copy, translate }));
