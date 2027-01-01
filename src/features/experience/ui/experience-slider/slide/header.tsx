// services, features, and other libraries
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { ExperienceLinks } from "@/features/experience/ui/experience-links";
import { ExperienceDetailsTrigger } from "@/features/experience/ui/experience-details";

// types
import type { Experience } from "@/features/experience/domain/models";

interface SlideHeaderProps {
  experience: Experience;
}

// The slide's header adds the "More Info" action, which opens the details overlay instead of navigating
export function SlideHeader({ experience }: SlideHeaderProps) {
  return (
    <ExperienceHeader experience={experience} headingLevel={3}>
      <ExperienceDetailsTrigger experience={experience} />
      <ExperienceLinks experience={experience} iconClassName="size-9" />
    </ExperienceHeader>
  );
}
