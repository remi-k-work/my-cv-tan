// services, features, and other libraries
import { Array, Option, Schema, pipe } from "effect";

// types
import type { MetaTag, PageHead } from "@/features/document-head/domain/page-head";
import type { JsonLdObject } from "@/features/document-head/domain/json-ld";

// constants
import { MARKDOWN_MEDIA_TYPE } from "@/domain/links";

const StructuredDataDocument = Schema.Struct({
  "@context": Schema.String,
  "@graph": Schema.Array(Schema.Record(Schema.String, Schema.Unknown)),
});
const decodeStructuredDataDocument = Schema.decodeUnknownSync(StructuredDataDocument);

const isTitleTag = (tag: MetaTag): tag is Extract<MetaTag, { readonly title: string }> => "title" in tag;

export const headTitle = (head: PageHead) =>
  pipe(
    head.meta,
    Array.findFirst(isTitleTag),
    Option.map(({ title }) => title),
    Option.getOrUndefined
  );

const isNamedMeta = (tag: MetaTag, name: string): tag is Extract<MetaTag, { readonly content: string }> =>
  "content" in tag && (("name" in tag && tag.name === name) || ("property" in tag && tag.property === name));

export const metaContents = (head: PageHead, name: string) =>
  pipe(
    head.meta,
    Array.filter((tag): tag is Extract<MetaTag, { readonly content: string }> => isNamedMeta(tag, name)),
    Array.map(({ content }) => content)
  );

export const metaContent = (head: PageHead, name: string) =>
  pipe(
    head.meta,
    Array.findFirst((candidate) => isNamedMeta(candidate, name)),
    Option.map(({ content }) => content),
    Option.getOrUndefined
  );

export const canonicalHref = (head: PageHead) =>
  pipe(
    head.links,
    Array.findFirst(({ rel }) => rel === "canonical"),
    Option.map(({ href }) => href),
    Option.getOrUndefined
  );

export const twinHref = (head: PageHead) =>
  pipe(
    head.links,
    Array.findFirst(({ rel, type }) => rel === "alternate" && type === MARKDOWN_MEDIA_TYPE),
    Option.map(({ href }) => href),
    Option.getOrUndefined
  );

export const isStructuredDataTag = (tag: MetaTag): tag is Extract<MetaTag, { readonly "script:ld+json": JsonLdObject }> => "script:ld+json" in tag;

export const graphOf = (head: PageHead) => {
  // The graph is the head's publication contract; a head without one is a test failure
  const document = pipe(
    head.meta,
    Array.findFirst(isStructuredDataTag),
    Option.map(({ "script:ld+json": graph }) => graph),
    Option.getOrThrowWith(() => new Error("Page head must publish its Structured-data graph"))
  );
  return decodeStructuredDataDocument(document)["@graph"];
};
