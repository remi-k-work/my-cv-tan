// services, features, and other libraries
import { chunkTextByWords } from "@/features/typewriter/domain/helpers";
import { cn } from "@/lib/utils";

// components
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { ExperienceLinks } from "@/features/experience/ui/experience-links";
import { ScreenShots } from "@/features/experience/ui/screen-shots";
import { SkillsUsed } from "./skills-used";
import { Typewriter } from "@/features/typewriter/ui/typewriter";

// types
import type { Experience } from "@/features/experience/domain/models";

interface ExperienceDetailsProps {
  experience: Experience;
  heading?: string;
  headingLevel?: 1 | 2;
  // The view transition replaces the details page's entrance; the overlay keeps its rise
  animated?: boolean;
  // The screenshot morph is a navigation effect; the modal suppresses it because the slider behind
  // it already carries the same view-transition name for the same Experience (see ScreenShots)
  sharedElement?: boolean;
}

// constants
import { MAX_CHUNK_LENGTH } from "@/features/typewriter/domain/constants";

export function ExperienceDetails({ experience, heading, headingLevel = 2, animated = true, sharedElement = true }: ExperienceDetailsProps) {
  const { txt } = experience;

  // Chunking is pure and the text is static per experience, so it is computed directly
  // during render without memoization — the result is identical on every render
  const paras = chunkTextByWords(txt, MAX_CHUNK_LENGTH);

  return (
    // The rise plays inside the overlay each time it opens; the details route yields its entrance to the view transition
    <article className={cn("mx-auto w-full max-w-4xl rounded-xl bg-surface-2 p-3", animated && "animate-rise")}>
      <ExperienceHeader experience={experience} heading={heading} headingLevel={headingLevel}>
        <ExperienceLinks experience={experience} iconClassName="size-11" />
      </ExperienceHeader>
      <ScreenShots experience={experience} priorityFirstFrame sharedElement={sharedElement} />
      <SkillsUsed skillsUsed={experience.skillsUsed} animated={animated} />
      {paras.map((para, index) => (
        <Typewriter key={index} fullText={para} />
      ))}
    </article>
  );
}
