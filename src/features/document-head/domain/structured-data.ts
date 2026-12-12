// services, features, and other libraries
import { Array, Predicate, Record } from "effect";

// types
import type { ImageFacts, Translate } from "@/domain/models";

type JsonLdValue = string | number | boolean | null | JsonLdObject | ReadonlyArray<JsonLdValue>;

export interface JsonLdObject {
  readonly [property: string]: JsonLdValue | undefined;
}

export interface JsonLdNode extends JsonLdObject {
  readonly "@type"?: string;
  readonly "@id"?: string;
}

export interface JsonLdEntity extends JsonLdNode {
  readonly "@id": string;
}

export type JsonLdEntities = ReadonlyArray<JsonLdEntity>;

// constants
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
  SITE_DESCRIPTION,
  SITE_NAME,
  SOCIAL_LINKS,
} from "@/domain/site";

// The two site-wide entity fragments every complete Structured-data graph merges into
export const WEBSITE_ID = `${HOME_URL}#website`;
export const PERSON_ID = `${HOME_URL}#person`;

// A request-local Map preserves first-occurrence order while merging shared entities by @id
const mergeEntities = (entities: JsonLdEntities): JsonLdEntities => {
  const merged = Array.reduce(entities, new Map<string, JsonLdEntity>(), (entitiesById, entity) => {
    // Filtering cannot remove the required string @id, although Record.filter cannot preserve that in its return type
    const defined = Record.filter(entity, Predicate.isNotUndefined) as JsonLdEntity;
    const previous = entitiesById.get(entity["@id"]);

    entitiesById.set(entity["@id"], previous === undefined ? defined : { ...previous, ...defined });
    return entitiesById;
  });

  return Array.fromIterable(merged.values());
};

// The address is protocol data: locality and country code stay as authored
const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;

export const imageObject = ({ src, width, height }: Pick<ImageFacts, "src" | "width" | "height">) =>
  ({ "@type": "ImageObject", url: src, width, height }) as const;

// The site-wide root entities every Structured-data graph merges into
const siteEntities = (translate: Translate): JsonLdEntities => [
  {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: translate(SITE_NAME),
    description: translate(SITE_DESCRIPTION),
    url: HOME_URL,
    inLanguage: SITE_LANGUAGES,
    mainEntity: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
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
    knowsLanguage: SITE_LANGUAGES,
    address: POSTAL_ADDRESS,
    homeLocation: { "@type": "Place", name: translate(HOME_LOCATION), address: POSTAL_ADDRESS },
    sameAs: SOCIAL_LINKS,
  },
];

export const structuredDataGraph = (translate: Translate, pageEntities: JsonLdEntities): JsonLdObject => ({
  "@context": "https://schema.org",
  "@graph": mergeEntities([...siteEntities(translate), ...pageEntities]),
});
