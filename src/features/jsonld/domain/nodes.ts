// services, features, and other libraries
import { Array, Predicate, Record } from "effect";

// types
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts, Translate } from "@/domain/models";
import type { Experience } from "@/features/experience/domain/models";
import type { JsonLdNode, JsonLdObject } from "./models";

interface ExperienceNodeInput {
  readonly kind: Experience["kind"];
  readonly id: string;
  readonly url: string;
  readonly role: string;
  readonly description: string;
  readonly language: SiteLanguage;
  readonly keywords: Array.NonEmptyReadonlyArray<string>;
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

// The address is protocol data: locality and country code stay as authored
const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;

// One ImageObject shape fed straight from any image descriptor (global banner, avatar, screenshot)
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
        name: translate(STATIC_PAGES[HOME_PATH].label),
        item: HOME_URL,
      },
      { "@type": "ListItem", position: 2, name, item: url },
    ],
  }) as const;

// Builds an EmployeeRole for employment or SoftwareSourceCode/CreativeWork for projects
export const experienceNode = ({ kind, id, url, role, description, language, keywords, image, repository }: ExperienceNodeInput): JsonLdNode =>
  kind === "employment"
    ? {
        // EmployeeRole describes employment without implying that a historical role is current
        // Known limitation: the dataset carries no structured start/end dates, so the role is not date-bounded
        "@type": "EmployeeRole",
        "@id": id,
        roleName: role,
        description,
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
        keywords: Array.join(keywords, ", "),
        codeRepository: repository,
      });

// Extends the site Person without allowing edge data to redirect the shared entity's identity
export const personEdge = (fields: JsonLdObject): JsonLdNode => ({ ...fields, "@type": "Person", "@id": PERSON_ID });

// The site-wide root entities every Structured-data graph merges into
export const siteNodes = (translate: Translate): ReadonlyArray<JsonLdNode> => [
  {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: translate(SITE_NAME),
    description: translate(SITE_DESCRIPTION),
    url: HOME_URL,
    inLanguage: [...SITE_LANGUAGES],
    mainEntity: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
    publisher: { "@id": PUBLISHER_ID },
  },
  {
    "@type": "Person",
    "@id": PERSON_ID,
    name: translate(SITE_NAME),
    description: translate(PERSON_DESCRIPTION),
    url: HOME_URL,
    image: imageObject(AVATAR),
    email: CONTACT_EMAIL,
    jobTitle: translate(JOB_TITLE),
    knowsAbout: Array.map(KNOWS_ABOUT, (topic) => translate(topic)),
    knowsLanguage: [...SITE_LANGUAGES],
    address: POSTAL_ADDRESS,
    homeLocation: { "@type": "Place", name: translate(HOME_LOCATION), address: POSTAL_ADDRESS },
    sameAs: [...SOCIAL_LINKS],
  },
  {
    "@type": "Organization",
    "@id": PUBLISHER_ID,
    name: translate(SITE_NAME),
    description: translate(SITE_DESCRIPTION),
    url: HOME_URL,
    address: POSTAL_ADDRESS,
    logo: imageObject(AVATAR),
    sameAs: [...SOCIAL_LINKS],
    member: { "@id": PERSON_ID },
  },
];
