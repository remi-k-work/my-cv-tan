// react
import { useId } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array } from "effect";
import { useGT } from "gt-tanstack-start";

// constants
import { MOTION_TOKENS } from "@/lib/motion-tokens";

// The chips' two class sets are static per animation flag, so they are merged once at module scope
// instead of re-running tailwind-merge on every chip on every render
const SKILL_CHIP_CLASSES = cn("rounded-full border bg-surface-1 px-3 py-1 text-text-2 select-none", "odd:bg-surface-2");
const SKILL_CHIP_ANIMATED_CLASSES = cn(SKILL_CHIP_CLASSES, "animate-rise");

// The skills a project leaned on
export function SkillsUsed({ skillsUsed, animated = true }: { skillsUsed: readonly string[]; animated?: boolean }) {
  const t = useGT();
  const headingId = useId();

  return (
    <section className="my-9" aria-labelledby={headingId}>
      <h3 id={headingId} className="mx-auto my-3 text-center tracking-widest text-accent uppercase">
        {t`Skills Used`}
      </h3>
      <ul className="flex list-none flex-wrap items-center justify-center gap-2 text-center">
        {Array.map(skillsUsed, (skillUsed, index) => (
          <li
            key={skillUsed}
            className={animated ? SKILL_CHIP_ANIMATED_CLASSES : SKILL_CHIP_CLASSES}
            style={animated ? { animationDelay: `${index * MOTION_TOKENS.duration.slow}s` } : undefined}
          >
            {skillUsed}
          </li>
        ))}
      </ul>
    </section>
  );
}
