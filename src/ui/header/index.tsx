// react
import { useMemo } from "react";

// tanstack
import { useRouterState } from "@tanstack/react-router";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array } from "effect";
import { useGT, useLocale, useMessages } from "gt-tanstack-start";
import { cvPdfHref } from "@/domain/downloads";
import { preferredLanguageFromLocale } from "@/domain/language";

// components
import { NavItem } from "./nav-item";
import { LangChanger } from "@/features/data/ui/lang-changer";

// constants
import { NAV_ITEMS } from "./constants";

// The header is persistent chrome that re-renders on every navigation because it tracks the
// pathname, so its fully static class sets are merged once at module scope
const HEADER_CLASSES = cn(
  "z-10 bg-surface-2 [grid-area:header]",
  "lg:sticky lg:top-0",
  "before:absolute before:top-12 before:left-0 before:-z-1 before:h-px before:w-full before:content-['']",
  "before:animate-spark-h before:bg-linear-to-r before:from-primary before:via-accent before:via-5% before:to-primary before:to-10% before:bg-size-[200%]",
  "lg:before:fixed lg:before:top-14",
  "max-lg:after:absolute max-lg:after:top-34 max-lg:after:left-0 max-lg:after:-z-1 max-lg:after:h-px max-lg:after:w-full max-lg:after:content-['']",
  "max-lg:after:animate-spark-h max-lg:after:bg-linear-to-r max-lg:after:from-primary max-lg:after:via-accent max-lg:after:via-5% max-lg:after:to-primary max-lg:after:to-10% max-lg:after:bg-size-[200%] max-lg:after:[animation-direction:reverse]!"
);
const NAV_LIST_CLASSES = cn(
  "grid place-content-evenly place-items-center gap-x-4 gap-y-1",
  "h-44 grid-flow-row grid-cols-4",
  "lg:h-28 lg:grid-flow-col lg:grid-cols-none"
);

export function Header() {
  const t = useGT();
  const m = useMessages();
  const locale = useLocale();
  const pathname = useRouterState({ select: (state) => (state.resolvedLocation ?? state.location).pathname });

  // The projection is a pure function of the language and the message binder, and GT memoizes both
  // per translations snapshot, so navigation re-renders reuse the items instead of rebuilding them
  const navItems = useMemo(() => NAV_ITEMS(cvPdfHref(preferredLanguageFromLocale(locale)), m), [locale, m]);

  return (
    <header className={HEADER_CLASSES}>
      <nav aria-label={t`Primary`} className="mx-2">
        <ul className={NAV_LIST_CLASSES}>
          {Array.map(navItems, (navItem, index) => (
            <li key={navItem.href} className="contents">
              <NavItem {...navItem} index={index} isActive={navItem.href === pathname} />
            </li>
          ))}
          <li className="contents">
            <LangChanger />
          </li>
        </ul>
      </nav>
    </header>
  );
}
