// services, features, and other libraries
import { cn } from "@/lib/utils";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";

// components
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { ExperienceLinks } from "@/features/experience/ui/experience-links";
import { ExperienceModalScreenshots, ExperiencePageScreenshots } from "@/features/experience/ui/screen-shots";
import { SkillsUsed } from "./skills-used";
import { Manuscript } from "@/features/typewriter/ui/manuscript";
import { Typewriter } from "@/features/typewriter/ui/typewriter";

// types
import type { Experience } from "@/features/experience/domain/models";
import type { ReactNode } from "react";

interface ExperienceDetailsLayoutProps {
  experience: Experience;
  heading?: string;
  headingLevel: 1 | 2;
  className?: string;
  children: ReactNode;
}

function ExperienceDetailsLayout({ experience, heading, headingLevel, className, children }: ExperienceDetailsLayoutProps) {
  return (
    <article className={cn("mx-auto w-full max-w-4xl rounded-xl bg-surface-2 p-3", className)}>
      <ExperienceHeader experience={experience} heading={heading} headingLevel={headingLevel}>
        <ExperienceLinks experience={experience} iconClassName="size-11" />
      </ExperienceHeader>
      {children}
    </article>
  );
}

interface ExperiencePageDetailsProps {
  experience: Experience;
  heading: string;
}

export function ExperiencePageDetails({ experience, heading }: ExperiencePageDetailsProps) {
  const paras = manuscriptParagraphs(experience.txt);

  return (
    <ExperienceDetailsLayout experience={experience} heading={heading} headingLevel={1}>
      <ExperiencePageScreenshots experience={experience} />
      <SkillsUsed skillsUsed={experience.skillsUsed} animated={false} />
      <Manuscript paragraphs={paras} />
    </ExperienceDetailsLayout>
  );
}

interface ExperienceModalDetailsProps {
  experience: Experience;
}

export function ExperienceModalDetails({ experience }: ExperienceModalDetailsProps) {
  const paras = manuscriptParagraphs(experience.txt);

  return (
    // The rise plays inside the overlay each time it opens; the details route yields its entrance to the view transition
    <ExperienceDetailsLayout experience={experience} headingLevel={2} className="animate-rise">
      <ExperienceModalScreenshots experience={experience} />
      <SkillsUsed skillsUsed={experience.skillsUsed} />
      {/* Keying by Experience restarts the opening phase at preview when the selection changes while mounted */}
      <Typewriter key={experience.slug} paragraphs={paras} />
    </ExperienceDetailsLayout>
  );
}
