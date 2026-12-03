// The rotating supporting copy a page may show between loads: the eyebrow and intro, never the
// heading, which the static page definitions own. The data service validates its payload against it.

// services, features, and other libraries
import { Schema } from "effect";

// types
import { PagePath } from "@/domain/models";

const PageHighlight = Schema.Struct({
  eyebrow: Schema.Trim.check(Schema.isNonEmpty()),
  intro: Schema.Trim.check(Schema.isNonEmpty()),
});

export const PageHighlights = Schema.Record(PagePath, PageHighlight);
export type PageHighlights = typeof PageHighlights.Type;

export const PageHighlightsList = Schema.Array(PageHighlights);
export type PageHighlightsList = typeof PageHighlightsList.Type;
