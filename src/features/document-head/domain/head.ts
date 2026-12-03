// One module for every head this feature publishes: the content builders each route calls, the
// root and route resolvers the service dispatches, and the two error fallbacks. They are one call
// chain — a route head resolves an outcome, then calls one content builder — so a reader follows it
// top to bottom instead of across two files that import each other's types.

// services, features, and other libraries
import { Array, Option, pipe } from "effect";
import { msg } from "gt-i18n";
import { experienceImageAlt, experiencePageIdentity, experienceSection } from "@/features/experience/domain/page-identity";
import { jsonLdGraph } from "@/features/jsonld/domain/serialize";
import { contactJsonLd, educationJsonLd, experienceJsonLd, homeJsonLd } from "@/features/jsonld/domain/page-graphs";
import { staticPage } from "@/domain/pages";
import { absoluteUrl } from "@/domain/urls";
import { canonicalLink, twinLink } from "@/domain/links";
import { siteNodes } from "@/features/jsonld/domain/nodes";
import { isIndexableMatchChain, isNotFoundMatch } from "./helpers";

// types
import type { JsonLdNodes } from "@/features/jsonld/domain/models";
import type { Localizer } from "@/domain/models";
import type { LinkTag } from "@/domain/links";
import type { ImageFacts, PageIdentity, PagePath, Translate, Localized } from "@/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList, ExperienceSection } from "@/features/experience/domain/models";
import type { SiteLanguage } from "@/domain/language";
import type { MatchChain, MetaTag, PageHead, RouteHeadSpec, RouteStatus } from "./models";
import type { StaticPageProjection } from "@/domain/pages";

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
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/lib/http";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { AUTHOR_URL, BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, NOT_FOUND_COPY, PUBLISHER_URL, SITE_NAME, UNAVAILABLE_COPY } from "@/domain/site";
import { SITE_LANGUAGES } from "@/domain/language";
import { ROOT_HEAD, SHELL_META } from "./constants";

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

// --- The content builders ---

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

// --- The error fallbacks ---

// The shared noindex envelope both error states publish
const errorHead = (title: string, description: string, links: Array<LinkTag>): PageHead => ({
  meta: [{ title: BRANDED_TITLE(title) }, { name: "robots", content: NOINDEX_FOLLOW }, { name: "description", content: description }],
  links,
  scripts: [],
});

// An Unavailable fallback (503) for a route that is still named: it keeps that route's canonical
export const unavailableHead = (pagePath: string, localizer: Localizer): PageHead => {
  const { translate } = localizer;

  return errorHead(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), [canonicalLink(absoluteUrl(pagePath))]);
};

// A Not-found fallback (404) with no route to name: it publishes no canonical
export const notFoundHead = (localizer: Localizer): PageHead => {
  const { translate } = localizer;

  return errorHead(translate(NOT_FOUND_COPY.title), translate(NOT_FOUND_COPY.description), []);
};

// --- The root and route resolvers ---

// Builds the root head elements, handling root-level not-found fallbacks if matched
export const rootHead = (matches: MatchChain, localizer: Localizer): PageHead => {
  if (matches.some(isNotFoundMatch)) {
    const fallback = notFoundHead(localizer);
    return { meta: [...SHELL_META, ...fallback.meta], links: [...ROOT_HEAD.links, ...fallback.links], scripts: fallback.scripts };
  }

  // Each document gets its own meta and link arrays
  return { ...ROOT_HEAD, meta: [...ROOT_HEAD.meta], links: [...ROOT_HEAD.links] };
};

const hasNotFound = (matchStatus: RouteStatus, matches: MatchChain): boolean => matchStatus === "notFound" || matches.some(isNotFoundMatch);

// Builds route head metadata, suppressing stale data on errors and delegating 404s to root
export const routeHead = <TData>({ loaderData, matches, matchStatus, fallbackPath, build }: RouteHeadSpec<TData>, localizer: Localizer): PageHead => {
  if (hasNotFound(matchStatus, matches)) return { meta: [], links: [], scripts: [] };
  if (!isIndexableMatchChain(matches) || loaderData === null || loaderData === undefined) return unavailableHead(fallbackPath, localizer);

  return build(loaderData, localizer);
};
