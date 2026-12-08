// services, features, and other libraries
import { Array, HashMap, Option, Predicate, Record } from "effect";

// types
import type { ImageFacts, Translate } from "@/domain/models";
import type { JsonLdNode, JsonLdObject } from "./models";

// constants
import { HOME_PATH } from "@/domain/constants";
import { SITE_LANGUAGES } from "@/domain/language";
import { STATIC_PAGES } from "@/domain/pages";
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
  SITE_DESCRIPTION,
  SITE_NAME,
  SOCIAL_LINKS,
  WEBSITE_ID,
} from "@/domain/site";

type NodeKey = string | number;

interface MergeState {
  readonly order: ReadonlyArray<NodeKey>;
  readonly nodes: HashMap.HashMap<NodeKey, JsonLdNode>;
}

const emptyMergeState: MergeState = { order: [], nodes: HashMap.empty<NodeKey, JsonLdNode>() };

// Keeps first-occurrence order and merges shared entities by @id; TanStack owns JSON serialization and safe HTML embedding
const mergeNodes = (nodes: ReadonlyArray<JsonLdNode>): ReadonlyArray<JsonLdNode> => {
  const { order, nodes: merged } = Array.reduce(nodes, emptyMergeState, (state, node, index) => {
    const defined = Record.filter(node, Predicate.isNotUndefined);
    const id = defined["@id"];
    const key: NodeKey = Predicate.isString(id) ? id : index;

    return Option.match(HashMap.get(state.nodes, key), {
      onNone: () => ({
        order: Array.append(state.order, key),
        nodes: HashMap.set(state.nodes, key, defined),
      }),
      onSome: (previous) => ({
        order: state.order,
        nodes: HashMap.set(state.nodes, key, { ...previous, ...defined }),
      }),
    });
  });

  return Array.getSomes(Array.map(order, (key) => HashMap.get(merged, key)));
};

// The address is protocol data: locality and country code stay as authored
const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;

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
    knowsLanguage: [...SITE_LANGUAGES],
    address: POSTAL_ADDRESS,
    homeLocation: { "@type": "Place", name: translate(HOME_LOCATION), address: POSTAL_ADDRESS },
    sameAs: [...SOCIAL_LINKS],
  },
];

export const structuredDataGraph = (nodes: ReadonlyArray<JsonLdNode>): JsonLdObject => ({ "@context": "https://schema.org", "@graph": mergeNodes(nodes) });
