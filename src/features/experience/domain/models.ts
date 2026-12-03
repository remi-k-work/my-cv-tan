// services, features, and other libraries
import { Option, Schema } from "effect";

// types
import type { ImageFacts, PageIdentity } from "@/domain/models";

export type Experience = typeof Experience.Type;
export type ExperienceList = typeof ExperienceList.Type;
export type ExperienceSection = Experience["kind"];

// constants
import { HOME_PATH } from "@/domain/constants";
import { STATIC_PAGES } from "@/domain/pages";

// The grammar rejects every dotted asset, download, machine document, and the `.md` suffix; only
// the dotless root names need an explicit reservation
const RESERVED_ROOT_SLUGS = new Set(
  [
    ...Object.keys(STATIC_PAGES).map((path) => path.replace(/^\//, "")),
    STATIC_PAGES[HOME_PATH].twinPath.replace(/^\//, "").replace(/\.md$/, ""),
    "exp", // legacy redirect prefix
  ].filter(Boolean)
);

// Root-level route names cannot be experience slugs; the grammar also rejects the `.md` suffix and
// every name URL encoding cannot represent
const ExperienceSlug = Schema.Trim.check(
  Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  Schema.makeFilter((slug: string) => !RESERVED_ROOT_SLUGS.has(slug), { title: "non-reserved experience slug" })
);

export const Experience = Schema.Struct({
  kind: Schema.Literals(["employment", "portfolio"]),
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
  readonly twinPath: string;
}

// Full detail projections add narrative and image facts to the lightweight identity; the shared
// title, description, canonical and language are the PageIdentity every surface reads
export interface ExperiencePageIdentity extends ExperienceIdentity, PageIdentity {
  readonly experience: Experience;
  readonly screenshot: Option.Option<ImageFacts>;
}
