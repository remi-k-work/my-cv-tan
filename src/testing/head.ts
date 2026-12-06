// services, features, and other libraries
import { Schema } from "effect";

// types
import type { PageHead } from "@/features/document-head/domain/models";

const StructuredDataDocument = Schema.Struct({
  "@context": Schema.String,
  "@graph": Schema.Array(Schema.Record(Schema.String, Schema.Unknown)),
});
const decodeStructuredDataDocument = Schema.decodeUnknownSync(StructuredDataDocument);

export const headTitle = (head: PageHead) => head.meta.find((tag) => "title" in tag)?.title;

export const metaContent = (head: PageHead, key: "property" | "name", value: string) => {
  const tag = head.meta.find(
    (candidate) =>
      (key === "name" && "name" in candidate && candidate.name === value) || (key === "property" && "property" in candidate && candidate.property === value)
  );
  return tag !== undefined && "content" in tag ? tag.content : undefined;
};

export const graphOf = (head: PageHead) => {
  const document = head.meta.find((tag) => "script:ld+json" in tag)?.["script:ld+json"];
  return decodeStructuredDataDocument(document)["@graph"];
};

export const nodeOf = (graph: ReadonlyArray<Record<string, unknown>>, type: string, idFragment?: string) =>
  graph.find((node) => node["@type"] === type && (idFragment === undefined || String(node["@id"]).endsWith(idFragment)));
