// services, features, and other libraries
import { Option, Schema } from "effect";

// types
import type { ImageFacts, PageIdentity } from "@/domain/models";

export type Experience = typeof Experience.Type;
export type ExperienceList = typeof ExperienceList.Type;
export type ExperienceSection = "employment" | "portfolio";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { LLMS_TXT_INDEX, SITEMAP_INDEX } from "@/domain/links";
import { STATIC_PAGES } from "@/domain/pages";

// Derive reserved root-level slugs from the Catalogue so adding a page or downloadable
// document cannot silently collide with the dynamic /{-$slug} route
const RESERVED_SLUGS = new Set(
  [
    ...Object.keys(STATIC_PAGES).map((path) => path.replace(/^\//, "")),
    "index",
    "exp",
    ...DOWNLOADABLE_DOCUMENTS.map(({ path }) => path.replace(/^\//, "")),
    LLMS_TXT_INDEX.name,
    SITEMAP_INDEX.name,
    "robots.txt",
    "opengraph-image.jpg",
    "avatar.jpg",
    "icon.svg",
    "layers.png",
    "layers-2x.png",
    "marker-icon.png",
    "marker-icon-2x.png",
    "marker-shadow.png",
  ]
    .filter(Boolean)
    .map((slug) => slug.toLowerCase())
);

// Root-level route names cannot be experience slugs, and a `.md` suffix would make an HTML
// canonical resolve to the Markdown twin of a shorter slug
const ExperienceSlug = Schema.Trim.check(
  Schema.isNonEmpty(),
  Schema.isPattern(/^(?!\.{1,2}$)[\s\S]+$/u),
  Schema.isPattern(/^[^\uD800-\uDFFF]+$/u),
  Schema.isPattern(/^(?![\s\S]*\.md$)[\s\S]+$/iu),
  Schema.makeFilter((slug: string) => !RESERVED_SLUGS.has(slug.toLowerCase()), { title: "non-reserved experience slug" })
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

// Identity shared by every experience representation, including projections that do not need a
// description or image and should not process the full narrative
export interface ExperienceIdentity extends Pick<PageIdentity, "language" | "canonical" | "title"> {
  readonly path: string;
  readonly markdownPath: string;
}

// Full detail projections add narrative and image facts to the lightweight identity; the shared
// title, description, canonical and language are the PageIdentity every surface reads
export interface ExperiencePageIdentity extends ExperienceIdentity, PageIdentity {
  readonly experience: Experience;
  readonly screenshot: Option.Option<ImageFacts>;
}
