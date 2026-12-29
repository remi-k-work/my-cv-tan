// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array } from "effect";
import { chunkTextBySentences } from "@/features/typewriter/domain/helpers";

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

// constants
import { MAX_CHUNK_LENGTH, MIN_CHUNK_LENGTH } from "@/features/typewriter/domain/constants";

export function ExperienceDetails({ experience, heading, headingLevel = 2, animated = true, sharedElement = true }: ExperienceDetailsProps) {
  const { txt } = experience;
  const paras = chunkTextBySentences(txt, MAX_CHUNK_LENGTH, MIN_CHUNK_LENGTH);

  return (
    // The rise plays inside the overlay each time it opens; the details route yields its entrance to the view transition
    <article className={cn("mx-auto w-full max-w-4xl rounded-xl bg-surface-2 p-3", animated && "animate-rise")}>
      <ExperienceHeader experience={experience} heading={heading} headingLevel={headingLevel}>
        <ExperienceLinks experience={experience} iconClassName="size-11" />
      </ExperienceHeader>
      <ScreenShots experience={experience} priorityFirstFrame sharedElement={sharedElement} />
      <SkillsUsed skillsUsed={experience.skillsUsed} animated={animated} />
      {animated ? Array.map(paras, (para, index) => <Typewriter key={index} fullText={para} />) : <Manuscript paragraphs={paras} />}
    </article>
  );
}
