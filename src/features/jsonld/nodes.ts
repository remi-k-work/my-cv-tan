// The JSON-LD node vocabulary: the page and item nodes the graph builders emit, and the site-wide
// root entities every page graph merges into

// services, features, and other libraries
import { Array, Option, Predicate, Record, pipe } from "effect";

// types
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Translate } from "@/domain/models";
import type { JsonLdNode, JsonLdNodes, JsonLdObject } from "./models";

// The page-node vocabulary this module's builders share with the graph assemblers
export type PageNodeType = "WebPage" | "ContactPage" | "CollectionPage" | "ProfilePage";

interface WebPageNodeInput {
  readonly type: PageNodeType;
  readonly id: string;
  readonly url: string;
  readonly name: string;
  readonly description: string;
  readonly language: SiteLanguage;
  readonly breadcrumb?: boolean;
  readonly mainEntity?: JsonLdNode;
  readonly primaryImageOfPage?: JsonLdNode;
  readonly hasPart?: JsonLdNodes;
  readonly relatedLinks?: ReadonlyArray<string>;
}

interface CollectionNodeInput {
  readonly id: string;
  readonly name: string;
  readonly language: SiteLanguage;
  readonly parts: ReadonlyArray<JsonLdNode>;
  readonly url?: string;
}

interface ExperienceItemNodeInput {
  readonly employment: boolean;
  readonly id: string;
  readonly url: string;
  readonly role: string;
  readonly description: string;
  readonly language: SiteLanguage;
  readonly keywords: ReadonlyArray<string>;
  readonly image?: JsonLdNode;
  readonly repository?: string;
}

// constants
import { HOME_PATH } from "@/domain/constants";
import { SITE_LANGUAGES } from "@/domain/language";
import {
  AVATAR,
  CONTACT_EMAIL,
  HOME_COUNTRY,
  HOME_LOCALITY,
  HOME_LOCATION,
  HOME_URL,
  JOB_TITLE,
  KNOWS_ABOUT,
  PERSON_DESCRIPTION,
  PERSON_ID,
  PUBLISHER_ID,
  SITE_DESCRIPTION,
  SITE_NAME,
  SOCIAL_LINKS,
  WEBSITE_ID,
} from "@/domain/site";
import { STATIC_PAGES } from "@/domain/pages";

// Strip undefined properties so JSON-LD nodes never publish unset optional keys
export const definedNode = <T extends JsonLdObject>(node: T): JsonLdNode => Record.filter(node, Predicate.isNotUndefined);

const nonEmptyItems = <A>(items: ReadonlyArray<A> | undefined): Option.Option<Array.NonEmptyReadonlyArray<A>> =>
  pipe(Option.fromUndefinedOr(items), Option.filter(Array.isReadonlyArrayNonEmpty));

// Converts undefined or empty arrays to undefined so JSON-LD nodes omit empty relation lists
const nonEmptyOrUndefined = <A>(items: ReadonlyArray<A> | undefined): ReadonlyArray<A> | undefined => Option.getOrUndefined(nonEmptyItems(items));

// Schema.org keywords is a comma-separated text field; an empty list must vanish, not publish ""
const keywordsText = (keywords: ReadonlyArray<string>): string | undefined =>
  pipe(nonEmptyItems(keywords), Option.map(Array.join(", ")), Option.getOrUndefined);

export const webPageNode = ({
  type,
  id,
  url,
  name,
  description,
  language,
  breadcrumb: hasBreadcrumb,
  mainEntity,
  primaryImageOfPage,
  hasPart,
  relatedLinks,
}: WebPageNodeInput): JsonLdNode =>
  definedNode({
    "@type": type,
    "@id": id,
    url,
    name,
    description,
    inLanguage: language,
    isPartOf: { "@id": WEBSITE_ID },
    breadcrumb: hasBreadcrumb ? { "@id": `${id}#breadcrumb` } : undefined,
    mainEntity,
    primaryImageOfPage,
    hasPart: nonEmptyOrUndefined(hasPart),
    relatedLink: nonEmptyOrUndefined(relatedLinks),
  });

export const collectionNode = ({ id, name, language, parts, url }: CollectionNodeInput): JsonLdNode =>
  definedNode({
    "@type": "Collection",
    "@id": id,
    url,
    name,
    inLanguage: language,
    // Same empty-list omission as webPageNode, so no builder publishes a redundant `hasPart: []`
    hasPart: nonEmptyOrUndefined(parts),
  });

// One ImageObject shape fed straight from any image descriptor (global banner, avatar, screenshot),
// so callers never destructure to positional arguments and no site re-spells the node by hand
export const imageObject = ({ src, width, height }: Pick<ImageFacts, "src" | "width" | "height">) =>
  ({ "@type": "ImageObject", url: src, width, height }) as const;

export const breadcrumb = (translate: Translate, url: string, name: string) =>
  ({
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        // The root crumb names the page the header links to, so it reads that page's catalogue label
        // instead of inventing a second English source for "home"
        name: translate(STATIC_PAGES[HOME_PATH].label),
        item: HOME_URL,
      },
      { "@type": "ListItem", position: 2, name, item: url },
    ],
  }) as const;

// Builds an EmployeeRole for employment or SoftwareSourceCode/CreativeWork for projects
export const experienceItemNode = ({
  employment,
  id,
  url,
  role,
  description,
  language,
  keywords,
  image,
  repository,
}: ExperienceItemNodeInput): JsonLdNode =>
  employment
    ? {
        // EmployeeRole describes employment without implying that a historical role is current.
        // Known limitation: the dataset carries no structured start/end dates, so the role is not
        // date-bounded; a date-aware employment model is a separate content project.
        "@type": "EmployeeRole",
        "@id": id,
        roleName: role,
        description,
        // The role's member edge records the person without claiming this historical job is current
        member: { "@id": PERSON_ID },
        mainEntityOfPage: { "@id": url },
      }
    : definedNode({
        "@type": Predicate.isUndefined(repository) ? "CreativeWork" : "SoftwareSourceCode",
        "@id": id,
        name: role,
        description,
        image,
        url,
        mainEntityOfPage: { "@id": url },
        inLanguage: language,
        creator: { "@id": PERSON_ID },
        publisher: { "@id": PUBLISHER_ID },
        // The same join the Markdown twin's `skills` fact publishes, so the two spellings cannot drift
        keywords: keywordsText(keywords),
        codeRepository: repository,
      });

// Extends the site Person without allowing edge data to redirect the shared entity's identity
export const personEdge = (fields: JsonLdObject): JsonLdNode => ({
  ...fields,
  "@type": "Person",
  "@id": PERSON_ID,
});

export const educationalOrganizationNode = ({
  id,
  name,
  description,
  address,
}: {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly address: string;
}): JsonLdNode => ({
  "@type": "EducationalOrganization",
  "@id": id,
  name,
  description,
  address,
  alumni: { "@id": PERSON_ID },
});

export const contactPointNode = (id: string, url: string, email?: string): JsonLdNode =>
  definedNode({
    "@type": "ContactPoint",
    "@id": id,
    contactType: "author",
    url,
    email,
    availableLanguage: [...SITE_LANGUAGES],
  });

export const collectionPartNode = (canonical: string, name: string): JsonLdNode => ({
  "@type": "WebPage",
  "@id": canonical,
  url: canonical,
  name,
});

// The address is protocol data: locality and country code stay as authored, and only the human
// readable `homeLocation.name` below goes through the dictionary
const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;

const homePlace = (localize: Translate) => ({ "@type": "Place", name: localize(HOME_LOCATION), address: POSTAL_ADDRESS }) as const;

// The site-wide root entities every page graph merges into; the caller supplies the translator, so
// a Polish page publishes Polish prose while @type, @id, URLs, the email and the address stay
// protocol data
export const siteNodes = (localize: Translate): ReadonlyArray<JsonLdNode> => [
  {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: localize(SITE_NAME),
    description: localize(SITE_DESCRIPTION),
    url: HOME_URL,
    inLanguage: [...SITE_LANGUAGES],
    mainEntity: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
    publisher: { "@id": PUBLISHER_ID },
  },
  {
    "@type": "Person",
    "@id": PERSON_ID,
    name: localize(SITE_NAME),
    description: localize(PERSON_DESCRIPTION),
    url: HOME_URL,
    image: imageObject(AVATAR),
    // The public address is already published by the AI index and the contact page; keeping it on
    // the site-wide Person makes the entity self-contained for parsers that never fetch a second page
    email: CONTACT_EMAIL,
    jobTitle: localize(JOB_TITLE),
    knowsAbout: Array.map(KNOWS_ABOUT, (topic) => localize(topic)),
    knowsLanguage: [...SITE_LANGUAGES],
    address: POSTAL_ADDRESS,
    homeLocation: homePlace(localize),
    sameAs: [...SOCIAL_LINKS],
  },
  {
    "@type": "Organization",
    "@id": PUBLISHER_ID,
    name: localize(SITE_NAME),
    description: localize(SITE_DESCRIPTION),
    url: HOME_URL,
    address: POSTAL_ADDRESS,
    logo: imageObject(AVATAR),
    sameAs: [...SOCIAL_LINKS],
    member: { "@id": PERSON_ID },
  },
];
