// services, features, and other libraries
import { Array } from "effect";
import { imageObject } from "./json-ld";

// types
import type { Translate } from "@/domain/models";
import type { JsonLdEntities, JsonLdEntity, JsonLdObject } from "./json-ld";

// constants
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
import { SITE_LANGUAGES } from "@/domain/language";

const WEBSITE_ID = `${HOME_URL}#website`;
const PERSON_ID = `${HOME_URL}#person`;
export const WEBSITE_REFERENCE = { "@id": WEBSITE_ID } as const;
export const PERSON_REFERENCE = { "@id": PERSON_ID } as const;

// The address is protocol data: locality and country code stay as authored
const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;
const AVATAR_IMAGE = imageObject(AVATAR);

type SiteEntities = readonly [JsonLdEntity, JsonLdEntity];

const buildSiteEntities = (translate: Translate): SiteEntities => {
  const name = translate(SITE_NAME);

  return [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name,
      description: translate(SITE_DESCRIPTION),
      url: HOME_URL,
      inLanguage: SITE_LANGUAGES,
      mainEntity: PERSON_REFERENCE,
      author: PERSON_REFERENCE,
      publisher: PERSON_REFERENCE,
    },
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name,
      description: translate(PERSON_DESCRIPTION),
      url: HOME_URL,
      image: AVATAR_IMAGE,
      email: CONTACT_EMAIL,
      jobTitle: translate(JOB_TITLE),
      knowsAbout: Array.map(KNOWS_ABOUT, (topic) => translate(topic)),
      knowsLanguage: SITE_LANGUAGES,
      address: POSTAL_ADDRESS,
      homeLocation: { "@type": "Place", name: translate(HOME_LOCATION), address: POSTAL_ADDRESS },
      sameAs: SOCIAL_LINKS,
    },
  ];
};

// Each localized builder shares site entities while keeping page-specific Person relationships isolated
export const siteGraph = (translate: Translate) => {
  let site: SiteEntities | undefined;

  return (person?: JsonLdObject): JsonLdEntities => {
    const entities = (site ??= buildSiteEntities(translate));
    if (person === undefined) return entities;

    const [website, basePerson] = entities;
    return [website, { ...basePerson, ...person }];
  };
};
