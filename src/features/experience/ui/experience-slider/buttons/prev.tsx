// react
import { memo } from "react";

// services, features, and other libraries
import { useGT } from "gt-tanstack-start";

// components
import { SlideButton } from "./slide-button";

// assets
import { PrevIcon } from "@/assets/icons/prev";

// types
interface PrevProps {
  disabled: boolean;
  onPrev: () => void;
}

// Every flip re-renders the controls; the stable action prop lets the memo keep this button out
// of the rebuild unless its own disabled state changes
export const Prev = memo(function Prev({ disabled, onPrev }: PrevProps) {
  const t = useGT();
  const label = t`Previous Slide`;

  return (
    <SlideButton
      disabled={disabled}
      onClick={onPrev}
      label={label}
      icon={<PrevIcon className="size-6" aria-hidden="true" />}
      hoverTranslate="group-hover:-translate-x-1"
    />
  );
});
