// services, features, and other libraries
import { Array, HashSet, Schema, String } from "effect";

// types
import type { Option } from "effect";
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
  readonly startDate?: string;
  readonly endDate?: string;
  readonly keywords: Array.NonEmptyReadonlyArray<string>;
  readonly links: {
    readonly repository: Option.Option<string>;
    readonly live: Option.Option<string>;
    readonly video: Option.Option<string>;
  };
}

// constants
import { STATIC_PAGE_PATHS } from "@/domain/page-paths";

// The grammar rejects dotted routes and assets; dotless route and asset namespaces need explicit reservations
const RESERVED_ROOT_SLUGS = HashSet.fromIterable([
  ...Array.map(STATIC_PAGE_PATHS, (path) => String.replace(path, /^\//, "")),
  "index", // home Twin
  "exp", // legacy redirect namespace
  "api", // RPC route namespace
  "images", // public asset namespace
]);

// Route and asset names cannot be Experience slugs; the grammar also rejects suffixes and names URL encoding cannot represent
export const ExperienceSlug = Schema.Trim.check(
  Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  Schema.makeFilter((slug: string) => !HashSet.has(RESERVED_ROOT_SLUGS, slug), { title: "non-reserved experience slug" })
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
