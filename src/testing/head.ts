// services, features, and other libraries
import { Schema } from "effect";

// types
import type { MetaTag, PageHead } from "@/features/document-head/domain/page-head";

// constants
import { MARKDOWN_MEDIA_TYPE } from "@/domain/links";

const StructuredDataDocument = Schema.Struct({
  "@context": Schema.String,
  "@graph": Schema.Array(Schema.Record(Schema.String, Schema.Unknown)),
});
const decodeStructuredDataDocument = Schema.decodeUnknownSync(StructuredDataDocument);

export const headTitle = (head: PageHead) => head.meta.find((tag) => "title" in tag)?.title;

const isNamedMeta = (tag: MetaTag, name: string): tag is Extract<MetaTag, { readonly content: string }> =>
  "content" in tag && (("name" in tag && tag.name === name) || ("property" in tag && tag.property === name));

export const metaContents = (head: PageHead, name: string) => head.meta.flatMap((tag) => (isNamedMeta(tag, name) ? [tag.content] : []));

export const metaContent = (head: PageHead, name: string) => head.meta.find((candidate) => isNamedMeta(candidate, name))?.content;

export const canonicalHref = (head: PageHead) => head.links.find(({ rel }) => rel === "canonical")?.href;
export const twinHref = (head: PageHead) => head.links.find(({ rel, type }) => rel === "alternate" && type === MARKDOWN_MEDIA_TYPE)?.href;

export const graphOf = (head: PageHead) => {
  const document = head.meta.find((tag) => "script:ld+json" in tag)?.["script:ld+json"];
  return decodeStructuredDataDocument(document)["@graph"];
};
