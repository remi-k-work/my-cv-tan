// services, features, and other libraries
import { Schema } from "effect";
import { StaticPagePath } from "@/domain/models";

// types
export type PageHighlights = typeof PageHighlights.Type;
export type PageHighlightsList = typeof PageHighlightsList.Type;

const PageHighlight = Schema.Struct({
  eyebrow: Schema.Trim.check(Schema.isNonEmpty()),
  intro: Schema.Trim.check(Schema.isNonEmpty()),
});

export const PageHighlights = Schema.Record(StaticPagePath, PageHighlight);
export const PageHighlightsList = Schema.Array(PageHighlights);
