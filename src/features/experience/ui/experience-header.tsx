// types
import type { ReactNode } from "react";
import type { Experience } from "@/features/experience/domain/models";

interface ExperienceHeaderProps {
  experience: Experience;
  children?: ReactNode;
  heading?: string;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

// Shared experience header layout: year, heading and company on the left, action chips on the right
export function ExperienceHeader({ experience: { year, role, company }, children, heading, headingLevel = 2 }: ExperienceHeaderProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <header className="mb-4 flex min-h-28 gap-4 @md:min-h-auto">
      <div className="flex-4">
        <p className="text-sm font-semibold tracking-widest text-accent">{year}</p>
        <Heading className="text-xl">{heading ?? role}</Heading>
        <p className="text-text-2">{company}</p>
      </div>
      <div className="flex-3">
        <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>
      </div>
    </header>
  );
}
