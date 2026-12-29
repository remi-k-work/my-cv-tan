// services, features, and other libraries
import { cn } from "@/lib/utils";
import { manuscriptParagraphs } from "@/features/typewriter/domain/helpers";

// components
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { ExperienceLinks } from "@/features/experience/ui/experience-links";
import { ScreenShots } from "@/features/experience/ui/screen-shots";
import { SkillsUsed } from "./skills-used";
import { Manuscript } from "@/features/typewriter/ui/manuscript";
import { Typewriter } from "@/features/typewriter/ui/typewriter";

// types
import type { Experience } from "@/features/experience/domain/models";

interface ExperienceDetailsProps {
  experience: Experience;
  heading?: string;
  headingLevel?: 1 | 2;
  animated?: boolean;
  sharedElement?: boolean;
}

export function ExperienceDetails({ experience, heading, headingLevel = 2, animated = true, sharedElement = true }: ExperienceDetailsProps) {
  const paras = manuscriptParagraphs(experience.txt);

  return (
    // The rise plays inside the overlay each time it opens; the details route yields its entrance to the view transition
    <article className={cn("mx-auto w-full max-w-4xl rounded-xl bg-surface-2 p-3", animated && "animate-rise")}>
      <ExperienceHeader experience={experience} heading={heading} headingLevel={headingLevel}>
        <ExperienceLinks experience={experience} iconClassName="size-11" />
      </ExperienceHeader>
      <ScreenShots experience={experience} priorityFirstFrame sharedElement={sharedElement} />
      <SkillsUsed skillsUsed={experience.skillsUsed} animated={animated} />
      {/* Keying by Experience restarts the opening phase at preview when the selection changes while mounted */}
      {animated ? <Typewriter key={experience.slug} paragraphs={paras} /> : <Manuscript paragraphs={paras} />}
    </article>
  );
}
