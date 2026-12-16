// services, features, and other libraries
import { Array } from "effect";

// types
import type { ImageFacts } from "@/domain/models";

type JsonLdValue = string | number | boolean | JsonLdObject | ReadonlyArray<JsonLdValue>;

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

export const imageObject = ({ src, width, height }: Pick<ImageFacts, "src" | "width" | "height">) =>
  ({ "@type": "ImageObject", contentUrl: src, width, height }) as const;

export const entityReferences = (entities: JsonLdEntities): ReadonlyArray<JsonLdNode> => Array.map(entities, ({ "@id": id }) => ({ "@id": id }));
