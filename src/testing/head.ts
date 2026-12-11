// services, features, and other libraries
import { Schema } from "effect";

// types
import type { PageHead } from "@/features/document-head/domain/page-head";

// constants
import { MARKDOWN_MEDIA_TYPE } from "@/domain/links";

const StructuredDataDocument = Schema.Struct({
  "@context": Schema.String,
  "@graph": Schema.Array(Schema.Record(Schema.String, Schema.Unknown)),
});
const decodeStructuredDataDocument = Schema.decodeUnknownSync(StructuredDataDocument);

export const headTitle = (head: PageHead) => head.meta.find((tag) => "title" in tag)?.title;

export const metaContent = (head: PageHead, name: string) => {
  const tag = head.meta.find((candidate) => ("name" in candidate && candidate.name === name) || ("property" in candidate && candidate.property === name));
  return tag !== undefined && "content" in tag ? tag.content : undefined;
};

export const canonicalHref = (head: PageHead) => head.links.find(({ rel }) => rel === "canonical")?.href;
export const twinHref = (head: PageHead) => head.links.find(({ rel, type }) => rel === "alternate" && type === MARKDOWN_MEDIA_TYPE)?.href;

export const graphOf = (head: PageHead) => {
  const document = head.meta.find((tag) => "script:ld+json" in tag)?.["script:ld+json"];
  return decodeStructuredDataDocument(document)["@graph"];
};
