// services, features, and other libraries
import { Schema } from "effect";
import { PageHighlights } from "./page-highlights";
import { EducationList } from "@/features/education/domain/models";
import { ExperienceList } from "@/features/experience/domain/models";

// types
export type PageReadKey = keyof typeof PAGE_READ_SCHEMAS;
export type PageReads = {
  readonly [K in PageReadKey]: Schema.Schema.Type<(typeof PAGE_READ_SCHEMAS)[K]>;
};

// The localized datasets every page loader can read, with the value schema each one publishes; adapters derive their
// keyed records from this declaration so a new Page read cannot be added in one place and silently forgotten in another
export const PAGE_READ_SCHEMAS = {
  randomPageHighlights: PageHighlights,
  experienceList: ExperienceList,
  educationList: EducationList,
} as const;
