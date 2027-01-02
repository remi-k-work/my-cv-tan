// react
import { memo } from "react";

// tanstack
import { Link } from "@tanstack/react-router";

// services, features, and other libraries
import { cn } from "@/lib/utils";

// types
import type { ReactNode } from "react";

interface NavItemProps {
  href: string;
  title: string;
  icon: ReactNode;
  isActive: boolean;
  isExternal?: boolean;
  index: number;
}

// constants
import { MOTION_TOKENS } from "@/lib/motion-tokens";

// The item's two class sets are static per selection state, so they are merged once at module
// scope instead of re-running tailwind-merge on each of the two items a navigation flips
const NAV_ITEM_CLASSES = "relative isolate animate-rise border bg-surface-1 p-3 text-text-2 hover:text-accent";
const NAV_ITEM_ACTIVE_CLASSES = cn(NAV_ITEM_CLASSES, "border-text-1 transition-colors [&_svg]:size-13 [&_svg]:text-text-1");
const NAV_ITEM_IDLE_CLASSES = cn(NAV_ITEM_CLASSES, "hover:scale-110 hover:border-accent");

// The four animated spark segments running along the item's edges
function Sparks({ animDelay }: { animDelay: number }) {
  const style = { animationDelay: `${-animDelay}s` };

  return (
    <span className="contents" aria-hidden="true">
      <span
        className="absolute top-0 left-0 h-px w-full animate-spark-h-l bg-linear-to-r from-transparent via-accent via-5% to-transparent to-10% bg-size-[800%]"
        style={style}
      />
      <span
        className="absolute top-0 left-0 h-full w-px animate-spark-v-l bg-linear-to-b from-transparent via-accent via-5% to-transparent to-10% bg-size-[100%_800%] [animation-direction:reverse]!"
        style={style}
      />
      <span
        className="absolute bottom-0 left-0 h-px w-full animate-spark-h-l bg-linear-to-r from-transparent via-accent via-5% to-transparent to-10% bg-size-[800%] [animation-direction:reverse]!"
        style={style}
      />
      <span
        className="absolute top-0 right-0 h-full w-px animate-spark-v-l bg-linear-to-b from-transparent via-accent via-5% to-transparent to-10% bg-size-[100%_800%]"
        style={style}
      />
    </span>
  );
}

// Header tracks the current path, but only the old and new active links need to rebuild their icon and spark subtree
export const NavItem = memo(function NavItem({ href, title, icon, isActive, isExternal = false, index }: NavItemProps) {
  const className = isActive ? NAV_ITEM_ACTIVE_CLASSES : NAV_ITEM_IDLE_CLASSES;

  // Inline style, so the stagger survives no matter how the animation utility is ordered
  const style = { animationDelay: `${index * MOTION_TOKENS.duration.normal}s` };

  const content = (
    <>
      {isActive && (
        <span className="absolute inset-0 -z-1 bg-accent/10 shadow-[0_0_10px_var(--accent)] [view-transition-name:nav-active-glow]" aria-hidden="true" />
      )}
      <span className="contents [&_svg]:size-11" aria-hidden="true">
        {icon}
      </span>
      <Sparks animDelay={index ** 2} />
    </>
  );

  const common = { className, style, title, "aria-label": title } as const;

  return isExternal ? (
    <a {...common} href={href} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  ) : (
    <Link {...common} to={href} aria-current={isActive ? "page" : undefined}>
      {content}
    </Link>
  );
});
