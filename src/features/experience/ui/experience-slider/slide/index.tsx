// react
import { memo, useMemo } from "react";

// tanstack
import { Link } from "@tanstack/react-router";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { excerpt } from "@/features/experience/domain/helpers";
import { useTilt } from "@/features/experience/hooks/use-tilt";

// components
import { SlideHeader } from "./header";
import { ExperienceSlideScreenshots } from "@/features/experience/ui/screen-shots";

// types
import type { Experience } from "@/features/experience/domain/models";

interface SlideProps {
  experience: Experience;
  isSelected: boolean;
}

// constants
const SLIDE_EXCERPT_LENGTH = 240;

// The excerpt link's class set is fully static, so it is merged once at module scope instead of
// re-running tailwind-merge every time a selection flip re-renders the slide
const SLIDE_LINK_CLASSES = cn("mx-auto mt-3 block text-center", "hover:text-accent");

// Selection updates touch every wrapper, but only two slides change this prop, so memo skips tilt and screenshot work for the rest
export const Slide = memo(function Slide({ experience, experience: { slug, txt }, isSelected }: SlideProps) {
  const { style, handlers, glareStyle } = useTilt();
  // The excerpt is a pure projection of the static prose: the grapheme-segmented cut is computed
  // once per Manuscript instead of again every time a selection flip re-renders this slide
  const summary = useMemo(() => excerpt(txt, SLIDE_EXCERPT_LENGTH), [txt]);

  return (
    <motion.article className="@container relative rounded-xl bg-surface-1 p-3 select-none" style={style} {...handlers}>
      <SlideHeader experience={experience} />
      <ExperienceSlideScreenshots experience={experience} isSelected={isSelected} />
      <Link className={SLIDE_LINK_CLASSES} to="/{-$slug}" params={{ slug }}>
        {summary}
      </Link>
      <motion.div className="pointer-events-none absolute inset-0 rounded-xl" style={glareStyle} aria-hidden="true" />
    </motion.article>
  );
});
