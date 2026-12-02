// services, features, and other libraries
import { Option } from "effect";
import { experienceImageAlt, experiencePageIdentity, experienceSection } from "@/features/experience/domain/page-identity";
import { jsonLdGraph } from "@/features/jsonld/domain/serialize";
import { contactJsonLd, educationJsonLd, experienceJsonLd, homeJsonLd } from "@/features/jsonld/domain/page-graphs";
import { globalSocialImage, socialMeta } from "./social";
import { localizedStaticPage } from "@/domain/pages";
import { canonicalLink, twinLink } from "@/domain/links";
import { siteNodes } from "@/features/jsonld/domain/nodes";

// types
import type { JsonLdNodes } from "@/features/jsonld/domain/models";
import type { PageHead, SocialImage, SocialMetaInput } from "./models";
import type { StaticPageProjection } from "@/domain/pages";
import type { ImageFacts, PagePath, Translate, Localized, Localizer } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

interface PageHeadSpec {
  readonly social: SocialMetaInput;
  readonly markdownPath: string;
  readonly graph: JsonLdNodes;
  readonly localizer: Localizer;
}

// constants
import { INDEXABLE_ROBOTS } from "@/lib/http";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { BRANDED_TITLE } from "@/domain/site";

// The caller's one Localizer feeds both the site entities and the page graph
const pageHead = ({ social, markdownPath, graph, localizer }: PageHeadSpec): PageHead => ({
  meta: [
    { title: BRANDED_TITLE(social.title) },
    { name: "description", content: social.description },
    { name: "robots", content: INDEXABLE_ROBOTS },
    ...socialMeta(social),
  ],
  links: [canonicalLink(social.canonical), twinLink(markdownPath)],
  scripts: [jsonLdGraph([...siteNodes(localizer.translate), ...graph])],
});

const experienceCardImage = (title: string, image: Option.Option<ImageFacts>, translate: Translate): SocialImage =>
  Option.match(image, {
    onNone: () => globalSocialImage(translate),
    onSome: (screenshot) => ({
      ...screenshot,
      alt: experienceImageAlt(title, translate),
    }),
  });

export const experienceHead = (input: Localized<{ readonly experience: Experience }>): PageHead => {
  const identity = experiencePageIdentity(input);

  return pageHead({
    social: {
      title: identity.title,
      description: identity.description,
      canonical: identity.canonical,
      image: experienceCardImage(identity.title, identity.screenshot, input.translate),
      language: identity.language,
      ogType: "article",
      articleSection: experienceSection(identity.experience),
    },
    markdownPath: identity.markdownPath,
    graph: experienceJsonLd({ ...identity, translate: input.translate }),
    localizer: input,
  });
};

// Resolves the page's copy once, then derives its graph from that same copy
const staticPageHead = (localizer: Localizer, path: PagePath, graph: (copy: StaticPageProjection, translate: Translate) => JsonLdNodes): PageHead => {
  const copy = localizedStaticPage(path, localizer);

  return pageHead({
    social: {
      title: copy.title,
      description: copy.description,
      canonical: copy.canonical,
      image: globalSocialImage(localizer.translate),
      language: copy.language,
    },
    markdownPath: copy.mdHref,
    graph: graph(copy, localizer.translate),
    localizer,
  });
};

export const homeHead = (input: Localizer & { readonly experienceList: ExperienceList }): PageHead =>
  staticPageHead(input, HOME_PATH, (copy, translate) => homeJsonLd({ ...copy, translate, experienceList: input.experienceList }));

export const educationHead = (input: Localizer & { readonly educationList: EducationList }): PageHead =>
  staticPageHead(input, EDUCATION_PATH, (copy, translate) => educationJsonLd({ ...copy, translate, educationList: input.educationList }));

export const contactHead = (input: Localizer): PageHead => staticPageHead(input, CONTACT_PATH, (copy, translate) => contactJsonLd({ ...copy, translate }));
