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
import type { StaticPagePath, StaticPageTypeOfPath } from "@/domain/pages";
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

type StaticPageContentFor<Path extends StaticPagePath> = Extract<PageContent, { readonly type: StaticPageTypeOfPath<Path> }>;
type ExperiencePageContent = Extract<PageContent, { readonly type: "experience" }>;

// Each literal path is paired with the one Page content type STATIC_PAGES maps it to, so the identity (from the path)
// and the graph node (from the type) cannot describe different pages
type StaticPageHeadInput = {
  readonly [Path in StaticPagePath]: Localized<StaticPageContentFor<Path>> & { readonly address: PageAddress<Path> };
}[StaticPagePath];
type ExperiencePageHeadInput = Localized<ExperiencePageContent> & { readonly address: PageAddress<string> };
type PageHeadInput = StaticPageHeadInput | ExperiencePageHeadInput;

const experiencePageHead = (input: ExperiencePageHeadInput): PageHead => {
  const { experience } = input;
  const identity = experiencePageIdentity(input.address, experience, input);

  return buildPageHead({
    address: input.address,
    identity: { ...identity, translate: input.translate },
    image: { ...experienceSocialImage(experience.imageName), alt: experienceImageAlt(identity.title, input.translate) },
    openGraphType: "article",
    content: { type: "experience", experience },
  });
};

const staticPageHead = (input: StaticPageHeadInput): PageHead => {
  const identity = staticPageIdentity(input.address, input);

  return buildPageHead({
    address: input.address,
    identity: { ...identity, translate: input.translate },
    image: { ...GLOBAL_SOCIAL_IMAGE, alt: input.translate(GLOBAL_SOCIAL_IMAGE_ALT) },
    openGraphType: "website",
    content: input,
  });
};

export const pageHead = (input: PageHeadInput): PageHead => {
  if (input.type === "experience") return experiencePageHead(input);
  return staticPageHead(input);
};

// The route head supplies the page, localizer, and route-owned address positionally. The overloads tie the address
// type to the page arm at every call site; the implementation casts because the generic body cannot prove that
// pairing, which the route's address construction guarantees.
export function pageHeadFor<Path extends StaticPagePath>(page: StaticPageContentFor<Path>, localizer: Localizer, address: PageAddress<Path>): PageHead;
export function pageHeadFor(page: ExperiencePageContent, localizer: Localizer, address: PageAddress<string>): PageHead;
export function pageHeadFor(page: PageContent, localizer: Localizer, address: PageAddress<string>): PageHead {
  return pageHead({ ...page, ...localizer, address } as PageHeadInput);
}
