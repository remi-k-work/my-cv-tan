// services, features, and other libraries
import { Option, Schema, pipe } from "effect";

// types
import type { SiteLanguage } from "@/domain/language";
import type { MetaTag, PageHead } from "../models";

export const LANGUAGE: SiteLanguage = "en";

const decodeMetaTags = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Array(Schema.Record(Schema.String, Schema.String))));

export const metaTagsOf = (tags: ReadonlyArray<MetaTag>): ReadonlyArray<Record<string, string>> =>
  pipe(
    decodeMetaTags(JSON.stringify(tags)),
    Option.getOrElse<ReadonlyArray<Record<string, string>>>(() => [])
  );

export const metaOf = (head: PageHead) => metaTagsOf(head.meta ?? []);

export const tagContent = (tags: ReadonlyArray<Record<string, string>>, key: "property" | "name", value: string) =>
  tags.find((tag) => tag[key] === value)?.content;
