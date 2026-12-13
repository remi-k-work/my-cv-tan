// services, features, and other libraries
import { Schema } from "effect";

// types
import type { Array, Option } from "effect";
import type { SiteLanguage } from "@/domain/language";
import type { ImageFacts } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";

export type Experience = typeof Experience.Type;
export type ExperienceList = typeof ExperienceList.Type;

export interface ExperiencePageReference extends PageAddress {
  readonly title: string;
  readonly language: SiteLanguage;
}

export interface ExperiencePageMetadata {
  readonly screenshot: ImageFacts;
  readonly socialImage: ImageFacts;
  readonly imageAlt: string;
  readonly keywords: Array.NonEmptyReadonlyArray<string>;
  readonly links: {
    readonly repository: Option.Option<string>;
    readonly live: Option.Option<string>;
    readonly video: Option.Option<string>;
  };
}

export interface ExperiencePageProjection extends ExperiencePageReference, ExperiencePageMetadata {
  readonly description: string;
}

// constants
import { HOME_PATH, STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";

// The grammar rejects every dotted asset, download, machine document, and the `.md` suffix; only the dotless root names need an explicit reservation
const RESERVED_ROOT_SLUGS = new Set(
  [
    ...STATIC_PAGE_PATHS.map((path) => path.replace(/^\//, "")),
    STATIC_PAGES[HOME_PATH].twinPath.replace(/^\//, "").replace(/\.md$/, ""),
    "exp", // legacy redirect prefix
  ].filter(Boolean)
);

// Root-level route names cannot be experience slugs; the grammar also rejects the `.md` suffix and every name URL encoding cannot represent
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
