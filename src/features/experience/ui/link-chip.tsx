// services, features, and other libraries
import { cn } from "@/lib/utils";

// types
import type { ReactNode } from "react";

interface LinkChipProps {
  href: string;
  title: string;
  // Extra context (e.g. the experience identity) so repeated chips stay distinguishable by their accessible name
  context?: string;
  children: ReactNode;
}

// constants
// The chip's class set is fully static, so it is merged once at module scope
// instead of re-running tailwind-merge on every render of a link
const LINK_CHIP_CLASSES = cn(
  "rounded-full border border-text-1 p-1",
  "hover:scale-110 hover:border-accent hover:text-accent",
  // Same neon halo the reveal light bar casts, so the chips belong to the same light language
  "hover:shadow-[0_0_6px_var(--accent),0_0_12px_var(--accent)]",
  // Press feedback mirroring the .button utilities
  "active:scale-95 active:shadow-none"
);

// Round icon chip linking to an external page in a new tab
export function LinkChip({ href, title, context, children }: LinkChipProps) {
  return (
    <a className={LINK_CHIP_CLASSES} href={href} target="_blank" rel="noopener noreferrer" title={title} aria-label={context ? `${title} — ${context}` : title}>
      <span className="flex items-center justify-center" aria-hidden="true">
        {children}
      </span>
    </a>
  );
}
