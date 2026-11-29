// The site-wide JSON-LD root entities included in every page graph; they are structured data, not
// site identity, so they live beside the graph builders that use them

// services, features, and other libraries
import { Array } from "effect";

// types
import type { Translate } from "@/domain/models";
import type { JsonLdNode } from "./models";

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
  PERSON_ID,
  PUBLISHER_ID,
  SITE_DESCRIPTION,
  SITE_NAME,
  SOCIAL_LINKS,
  WEBSITE_ID,
} from "@/domain/site";
import { SITE_LANGUAGES } from "@/domain/constants";

// The address is protocol data: locality and country code stay as authored, and only the human
// readable `homeLocation.name` below goes through the dictionary
const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;
const AVATAR_IMAGE_OBJECT = { "@type": "ImageObject", url: AVATAR.src, width: AVATAR.width, height: AVATAR.height } as const;

const homePlace = (localize: Translate) => ({ "@type": "Place", name: localize(HOME_LOCATION), address: POSTAL_ADDRESS }) as const;

// Site-wide root entities included in every page graph; the caller supplies the translator, so a
// Polish page publishes Polish prose while `@type`, `@id`, URLs, the email and the address stay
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
    image: AVATAR_IMAGE_OBJECT,
    // The public address is already published by llms.txt and the contact page; keeping it on the
    // site-wide Person makes the entity self-contained for parsers that never fetch a second page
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
    logo: AVATAR_IMAGE_OBJECT,
    sameAs: [...SOCIAL_LINKS],
    member: { "@id": PERSON_ID },
  },
];
