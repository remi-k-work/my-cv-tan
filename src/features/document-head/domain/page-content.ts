// types
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// Content loaded for each Page type; heads and graphs select the facts they publish
export type PageContent =
  | { readonly type: "overview"; readonly experienceList: ExperienceList }
  | { readonly type: "education"; readonly educationList: EducationList }
  | { readonly type: "contact" }
  | { readonly type: "experience"; readonly experience: Experience };
