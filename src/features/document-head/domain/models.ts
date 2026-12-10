// types
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// The content each Page type publishes to the Page head and its graph
export type PageContent =
  | { readonly type: "overview"; readonly experienceList: ExperienceList }
  | { readonly type: "education"; readonly educationList: EducationList }
  | { readonly type: "contact" }
  | { readonly type: "experience"; readonly experience: Experience };
