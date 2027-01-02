// services, features, and other libraries
import { cn } from "@/lib/utils";

// components
import { Button } from "@base-ui/react";

// types
import type { ReactNode } from "react";

// A carousel navigation button: the same interactive shell for previous/next,
// differing only in the icon, the direction (which sets the way the icon nudges on hover),
// and the accessible label
interface SlideButtonProps {
  disabled: boolean;
  onClick: () => void;
  label: string;
  icon: ReactNode;
  // The navigation direction; the icon nudges toward it on hover
  direction: "prev" | "next";
}

// constants
const SLIDE_BUTTON_ICON_CLASSES = cn("inline-flex transition-transform");
const SLIDE_BUTTON_ICON_PREV_CLASSES = cn(SLIDE_BUTTON_ICON_CLASSES, "group-hover:-translate-x-1");
const SLIDE_BUTTON_ICON_NEXT_CLASSES = cn(SLIDE_BUTTON_ICON_CLASSES, "group-hover:translate-x-1");

export function SlideButton({ disabled, onClick, label, icon, direction }: SlideButtonProps) {
  const iconClassName = direction === "prev" ? SLIDE_BUTTON_ICON_PREV_CLASSES : SLIDE_BUTTON_ICON_NEXT_CLASSES;

  return (
    <Button className="button group p-2" disabled={disabled} title={label} aria-label={label} onClick={onClick}>
      <span className={iconClassName} aria-hidden="true">
        {icon}
      </span>
    </Button>
  );
}
