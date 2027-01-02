// react
import { memo } from "react";

// services, features, and other libraries
import { useGT } from "gt-tanstack-start";

// components
import { SlideButton } from "./slide-button";

// assets
import { NextIcon } from "@/assets/icons/next";

// types
interface NextProps {
  disabled: boolean;
  onNext: () => void;
}

// Every flip re-renders the controls; the stable action prop lets the memo keep this button out
// of the rebuild unless its own disabled state changes
export const Next = memo(function Next({ disabled, onNext }: NextProps) {
  const t = useGT();
  const label = t`Next Slide`;

  return (
    <SlideButton
      disabled={disabled}
      onClick={onNext}
      label={label}
      icon={<NextIcon className="size-6" aria-hidden="true" />}
      hoverTranslate="group-hover:translate-x-1"
    />
  );
});
