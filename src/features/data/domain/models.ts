// types
import type { EducationList } from "@/features/education/domain/models";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { PageHighlights } from "./page-highlights";

// The localized datasets every page loader can read; declared once; Data and PageData derive their shape from it, so
// a new dataset cannot be added in one place and silently forgotten in another
export type PageReads = {
  readonly randomPageHighlights: PageHighlights;
  readonly experienceList: ExperienceList;
  readonly educationList: EducationList;
};
