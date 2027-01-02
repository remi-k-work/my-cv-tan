// react
import { memo } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { useGT } from "gt-tanstack-start";

// components
import { Button } from "@base-ui/react";

// assets
import ViewfinderCircleIconS from "@heroicons/react/24/solid/ViewfinderCircleIcon";
import ViewfinderCircleIconO from "@heroicons/react/24/outline/ViewfinderCircleIcon";

// constants
import { SPRINGS } from "@/lib/motion-tokens";

// The dot's two class sets are static per selection state, so they are merged once at module
// scope instead of re-running tailwind-merge on each of the two dots a selection flip touches
const DOT_CLASSES = "button relative p-2";
const DOT_SELECTED_CLASSES = cn(DOT_CLASSES, "text-accent");

// types
interface DotProps {
  index: number;
  selected: boolean;
  onSelect: (index: number) => void;
  // Identifies this carousel's frame, so the spring stays within one slider even when several share a page
  frameLayoutId: string;
}

// Every dot is revisited when selection changes; stable props let only the old and new selected dots render again
export const Dot = memo(function Dot({ index, selected, onSelect, frameLayoutId }: DotProps) {
  const t = useGT();
  const number = index + 1;
  const label = t`Go to Slide ${{ number }}`;

  return (
    <Button
      className={selected ? DOT_SELECTED_CLASSES : DOT_CLASSES}
      onClick={() => onSelect(index)}
      title={label}
      aria-label={label}
      aria-current={selected ? "true" : undefined}
    >
      {/* The accent frame is handed to whichever dot is currently selected, so it springs across the row instead of blinking */}
      {selected && (
        <motion.span
          layoutId={frameLayoutId}
          className="pointer-events-none absolute inset-0 rounded-xl border border-accent"
          transition={SPRINGS.snappy}
          aria-hidden="true"
        />
      )}
      <motion.span className="inline-flex" initial={false} animate={{ scale: selected ? 1.25 : 1 }} transition={SPRINGS.snappy}>
        {selected ? <ViewfinderCircleIconS className="size-6" aria-hidden="true" /> : <ViewfinderCircleIconO className="size-6" aria-hidden="true" />}
      </motion.span>
    </Button>
  );
});
