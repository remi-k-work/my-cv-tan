// types
import type { PageHighlights } from "@/features/data/domain/page-highlights";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience } from "@/features/experience/domain/models";

// constants
export const sampleEmployment: Experience = {
  kind: "employment",
  slug: "sample-role",
  year: "Mar 2026",
  role: "Full-Stack Developer",
  company: "Sample Co",
  txt: "Built things with **care** and #hashtags.",
  gitHubLink: "https://github.com/example/repo",
  imageName: "01",
  skillsUsed: ["TypeScript", "React"],
};

export const samplePortfolio: Experience = {
  ...sampleEmployment,
  kind: "portfolio",
  txt: "Built things with care.",
};

export const sampleEducation: EducationList = [{ name: "Pratt Institute", year: "• 2002 — 2004 •", location: "New York, US", info: "Interactive Media." }];

export const pageHighlights: PageHighlights = {
  "/": { eyebrow: "Home", intro: "Stable home description." },
  "/education": { eyebrow: "Education", intro: "Stable education description." },
  "/contact": { eyebrow: "Contact", intro: "Stable contact description." },
};
