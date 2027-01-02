// react
import { useState } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Option } from "effect";
import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { useGT } from "gt-tanstack-start";
import { experienceDetailsSelectionAtom } from "@/features/experience/state/experience-details";

// components
import { Button, Dialog } from "@base-ui/react";
import { RevealText } from "@/ui/reveal-text";
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { ExperienceLinks } from "@/features/experience/ui/experience-links";
import { ExperienceModalScreenshots, ExperiencePageScreenshots } from "@/features/experience/ui/screen-shots";
import { SkillsUsed } from "./skills-used";
import { Manuscript } from "@/features/typewriter/ui/manuscript";
import { Typewriter } from "@/features/typewriter/ui/typewriter";

// assets
import InformationCircleIcon from "@heroicons/react/24/solid/InformationCircleIcon";
import XCircleIcon from "@heroicons/react/24/solid/XCircleIcon";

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

interface ExperiencePageDetailsProps {
  experience: Experience;
  heading: string;
}

interface ExperienceModalDetailsProps {
  experience: Experience;
}

interface ExperienceDialogShellProps {
  isOpen: boolean;
  onClosed: () => void;
  title: string;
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

// constants
// The shell's backdrop and popup class sets are fully static — every open/close re-render of the
// overlay would otherwise re-run tailwind-merge on them — so they are merged once at module scope
const DIALOG_BACKDROP_CLASSES = cn(
  "fixed inset-0 bg-black opacity-75",
  "transition-opacity duration-300 ease-in-out",
  "data-ending-style:opacity-0 data-starting-style:opacity-0",
  "supports-[-webkit-touch-callout:none]:absolute"
);
const DIALOG_POPUP_CLASSES = cn(
  "relative max-h-[90dvh] w-[90dvw] max-w-5xl overflow-x-clip overflow-y-auto bg-surface-1 p-1 text-text-1",
  "transition duration-300 ease-in-out",
  "data-ending-style:scale-90 data-ending-style:transform-[rotateX(6deg)] data-ending-style:opacity-0",
  "data-starting-style:scale-90 data-starting-style:transform-[rotateX(6deg)] data-starting-style:opacity-0"
);

// Pure presentation shell of the overlay: the overlay decides when it is open and what closing means
function ExperienceDialogShell({ isOpen, onClosed, title, children }: ExperienceDialogShellProps) {
  const t = useGT();

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) onClosed();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={DIALOG_BACKDROP_CLASSES} />
        <Dialog.Viewport className="fixed inset-0 flex items-center justify-center overflow-clip perspective-distant">
          <Dialog.Popup className={DIALOG_POPUP_CLASSES}>
            <header className="mb-6 flex items-center justify-between gap-4 bg-surface-2 p-1">
              <div className="flex items-center gap-2 text-text-2">
                <InformationCircleIcon className="size-11 flex-none" aria-hidden="true" />
                {/* Dialog.Title registers the heading as the popup's accessible name, so the dialog is announced with it */}
                <Dialog.Title
                  render={
                    <h2 className="inline-grid flex-1 overflow-clip text-xl tracking-widest uppercase">
                      <RevealText>{title}</RevealText>
                    </h2>
                  }
                />
              </div>
              <Button className="button" title={t`Close`} aria-label={t`Close`} onClick={onClosed}>
                <XCircleIcon className="size-9" aria-hidden="true" />
              </Button>
            </header>
            {children}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// The home-page overlay: subscribes to the selected Experience in isolation, so opening/closing the overlay
// doesn't re-render the sliders it sits on top of
export function ExperienceDetailsModal() {
  const t = useGT();

  const currExperience = useAtomValue(experienceDetailsSelectionAtom);
  const clearExperience = useAtomSet(experienceDetailsSelectionAtom);

  // The popup keeps rendering while Base UI plays the exit transition, but the selection atom is already
  // cleared by then: keying the body to the live selection would collapse the popup to its header
  // mid-animation. Mirror the selection into display state instead, so the body survives the fade-out
  // while the atom still clears immediately and a reopen starts fresh. Adjusting state during rendering
  // re-runs the component before commit; the atom's value is referentially stable while a selection is
  // open, so this converges after one adjustment and never loops.
  const [displayedExperience, setDisplayedExperience] = useState<Option.Option<Experience>>(currExperience);
  if (Option.isSome(currExperience) && displayedExperience !== currExperience) {
    setDisplayedExperience(currExperience);
  }

  return (
    <ExperienceDialogShell isOpen={Option.isSome(currExperience)} onClosed={() => clearExperience(Option.none())} title={t`Project Info & Description`}>
      {Option.match(displayedExperience, {
        onNone: () => null,
        onSome: (experience) => <ExperienceModalDetails experience={experience} />,
      })}
    </ExperienceDialogShell>
  );
}

export function ExperiencePageDetails({ experience, heading }: ExperiencePageDetailsProps) {
  return (
    <ExperienceDetailsLayout experience={experience} heading={heading} headingLevel={1}>
      <ExperiencePageScreenshots experience={experience} />
      <SkillsUsed skillsUsed={experience.skillsUsed} animated={false} />
      <Manuscript manuscript={experience.txt} />
    </ExperienceDetailsLayout>
  );
}

export function ExperienceModalDetails({ experience }: ExperienceModalDetailsProps) {
  return (
    // The rise plays inside the overlay each time it opens; the details route yields its entrance to the view transition
    <ExperienceDetailsLayout experience={experience} headingLevel={2} className="animate-rise">
      <ExperienceModalScreenshots experience={experience} />
      <SkillsUsed skillsUsed={experience.skillsUsed} />
      <Typewriter manuscript={experience.txt} />
    </ExperienceDetailsLayout>
  );
}
