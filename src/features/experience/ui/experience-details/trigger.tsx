// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Option } from "effect";
import { useAtomSet } from "@effect/atom-react";
import { useGT } from "gt-tanstack-start";
import { experienceDetailsSelectionAtom } from "@/features/experience/state/experience-details";

// assets
import InformationCircleIcon from "@heroicons/react/24/solid/InformationCircleIcon";

// types
import type { Experience } from "@/features/experience/domain/models";

interface ExperienceDetailsTriggerProps {
  experience: Experience;
}

// constants
// The trigger's class set is fully static, so it is merged once at module scope
// instead of re-running tailwind-merge on every render of the slide header
const DETAILS_TRIGGER_CLASSES = cn(
  "rounded-full border border-text-1 p-1",
  "hover:scale-110 hover:border-accent hover:text-accent",
  "hover:shadow-[0_0_6px_var(--accent),0_0_12px_var(--accent)]",
  // Press feedback mirroring the .button utilities
  "active:scale-95 active:shadow-none"
);

// The slide's "More Info" action, which opens the details overlay instead of navigating
export function ExperienceDetailsTrigger({ experience, experience: { role, company } }: ExperienceDetailsTriggerProps) {
  const t = useGT();
  const setSelectedExperience = useAtomSet(experienceDetailsSelectionAtom);

  return (
    <button
      type="button"
      className={DETAILS_TRIGGER_CLASSES}
      title={t`More Info`}
      aria-label={t`More Info — ${{ role }}, ${{ company }}`}
      onClick={() => setSelectedExperience(Option.some(experience))}
    >
      <InformationCircleIcon className="size-9" aria-hidden="true" />
    </button>
  );
}
