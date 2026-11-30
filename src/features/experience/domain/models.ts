// services, features, and other libraries
import { Option, Schema } from "effect";

// types
import type { ImageFacts, PageIdentity, Translation } from "@/domain/models";

// types
export type Experience = typeof Experience.Type;
export type ExperienceList = typeof ExperienceList.Type;
export type ExperienceSection = "employment" | "portfolio";

// Root-level route names cannot be experience slugs, and a `.md` suffix would make an HTML
// canonical resolve to the Markdown twin of a shorter slug
const ExperienceSlug = Schema.Trim.check(
  Schema.isNonEmpty(),
  Schema.isPattern(/^(?!\.{1,2}$)[\s\S]+$/u),
  Schema.isPattern(/^[^\uD800-\uDFFF]+$/u),
  Schema.isPattern(/^(?![\s\S]*\.md$)[\s\S]+$/iu),
  // Static pages and the legacy redirect outrank the dynamic detail route
  Schema.isPattern(/^(?!(?:index|education|contact|exp)$)[\s\S]+$/iu),
  // Discovery documents and public root assets outrank the dynamic detail route
  Schema.isPattern(
    /^(?!(?:llms\.txt|robots\.txt|sitemap\.xml|opengraph-image\.jpg|avatar\.jpg|my-cv(?:-pl)?\.pdf|my-certificates\.pdf|icon\.svg|layers(?:-2x)?\.png|marker-icon(?:-2x)?\.png|marker-shadow\.png)$)[\s\S]+$/iu
  )
);

export const Experience = Schema.Struct({
  type: Schema.Literals(["e", "p"]),
  slug: ExperienceSlug,
  year: Schema.Trim.check(Schema.isNonEmpty()),
  role: Schema.Trim.check(Schema.isNonEmpty()),
  company: Schema.Trim.check(Schema.isNonEmpty()),
  txt: Schema.Trim.check(Schema.isNonEmpty()),
  gitHubLink: Schema.optionalKey(Schema.Trim.check(Schema.isNonEmpty())),
  liveLink: Schema.optionalKey(Schema.Trim.check(Schema.isNonEmpty())),
  videoLink: Schema.optionalKey(Schema.Trim.check(Schema.isNonEmpty())),
  imageName: Schema.Trim.check(Schema.isNonEmpty(), Schema.isPattern(/^[^\uD800-\uDFFF]+$/u)),
  skillsUsed: Schema.NonEmptyArray(Schema.Trim.check(Schema.isNonEmpty())),
});
export const ExperienceList = Schema.Array(Experience);

// Shared input for the identity, content and head projections; the caller resolves the language
// once, so no projection reads the process-wide translator cache
export interface ExperienceIdentityInput extends Translation {
  readonly experience: Experience;
}

// Identity shared by every experience representation, including projections that do not need a
// description or image and should not process the full narrative
export interface ExperienceIdentity extends Pick<PageIdentity, "preferredLanguage" | "canonical" | "title"> {
  readonly path: string;
  readonly markdownPath: string;
}

// Full detail projections add narrative and image facts to the lightweight identity; the shared
// title, description, canonical and language are the PageIdentity every surface reads
export interface ExperienceSeo extends ExperienceIdentity, PageIdentity {
  readonly experience: Experience;
  readonly screenshot: Option.Option<ImageFacts>;
}
