import { buildContactTwin, buildEducationTwin, buildHomeTwin, twinDocument } from "@/features/markdown/domain/twins";

import type { PageHighlights } from "@/features/data/domain/page-highlights";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience } from "@/features/experience/domain/models";

// The employment sample exercises the richer narrative and employment headline every Twin and the
// AI index render, so its `txt` carries the inline Markdown markers those tests assert.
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

// The portfolio sample keeps the same identity so the two kinds cannot drift, but a plain narrative
// and the project headline the HTML head and sitemap surfaces assert.
export const samplePortfolio: Experience = {
  ...sampleEmployment,
  kind: "portfolio",
  txt: "Built things with care.",
};

export const sampleEducation: EducationList = [{ name: "Pratt Institute", year: "• 2002 — 2004 •", location: "New York, US", info: "Interactive Media." }];

// The rotating visible copy a page load may pick: the eyebrow and intro, never the stable heading
export const pageHighlights: PageHighlights = {
  "/": { eyebrow: "Home", intro: "Stable home description." },
  "/education": { eyebrow: "Education", intro: "Stable education description." },
  "/contact": { eyebrow: "Contact", intro: "Stable contact description." },
};

// Builders return a twin; tests almost always want the serialized document.
export const homeTwin = (input: Parameters<typeof buildHomeTwin>[0]) => twinDocument(buildHomeTwin(input));
export const educationTwin = (input: Parameters<typeof buildEducationTwin>[0]) => twinDocument(buildEducationTwin(input));
export const contactTwin = () => twinDocument(buildContactTwin());
