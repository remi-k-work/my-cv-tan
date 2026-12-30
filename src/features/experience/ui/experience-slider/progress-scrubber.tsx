// services, features, and other libraries
import { motion } from "motion/react";

// types
import type { MotionValue } from "motion/react";

interface ProgressScrubberProps {
  progress: MotionValue<number>;
}

// Decorative rail-progress indicator: the fill spring-tracks Embla's scroll progress and is hidden
// from assistive technology because the counter, dots, and live region already report the position
export function ProgressScrubber({ progress }: ProgressScrubberProps) {
  return (
    <div className="h-1 overflow-hidden rounded-full bg-surface-1 [grid-area:scrubber]" aria-hidden="true">
      <motion.div className="size-full origin-left rounded-full bg-accent" style={{ scaleX: progress }} />
    </div>
  );
}
