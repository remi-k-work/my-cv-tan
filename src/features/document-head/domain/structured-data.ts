// services, features, and other libraries
import { Array, HashMap, Option, Predicate, Record } from "effect";

// types
import type { ImageFacts, Translate } from "@/domain/models";

type JsonLdValue = string | number | boolean | null | JsonLdObject | ReadonlyArray<JsonLdValue>;
type NodeKey = string | number;

export interface JsonLdObject {
  readonly [property: string]: JsonLdValue | undefined;
}

export interface JsonLdNode extends JsonLdObject {
  readonly "@type"?: string;
  readonly "@id"?: string;
}

export type JsonLdNodes = ReadonlyArray<JsonLdNode>;

interface MergeState {
  readonly order: ReadonlyArray<NodeKey>;
  readonly nodes: HashMap.HashMap<NodeKey, JsonLdNode>;
}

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

// The site-wide root entities every Structured-data graph merges into
const siteNodes = (translate: Translate): JsonLdNodes => [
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

export const structuredDataGraph = (nodes: ReadonlyArray<JsonLdNode>): JsonLdObject => ({ "@context": "https://schema.org", "@graph": mergeNodes(nodes) });

export const completeStructuredDataGraph = (translate: Translate, pageNodes: JsonLdNodes): JsonLdObject =>
  structuredDataGraph([...siteNodes(translate), ...pageNodes]);
