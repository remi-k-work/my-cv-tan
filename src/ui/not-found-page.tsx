// react
import { useId } from "react";

// tanstack
import { Link } from "@tanstack/react-router";

// services, features, and other libraries
import { useMessages } from "gt-tanstack-start";

// constants
import { STATIC_PAGES } from "@/domain/pages";
import { HOME_PATH } from "@/domain/page-paths";
import { NOT_FOUND_COPY } from "@/domain/site";

export function NotFoundPage() {
  const headingId = useId();
  const m = useMessages();
  const heading = m(NOT_FOUND_COPY.title);
  const explanation = m(NOT_FOUND_COPY.description);
  const homeLabel = m(STATIC_PAGES[HOME_PATH].label);

  return (
    <section aria-labelledby={headingId} className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 py-12 text-center">
      <h1 id={headingId} className="text-3xl">
        {heading}
      </h1>
      <p>{explanation}</p>
      {/* The overview route addressed the way every internal link addresses it: the href still reaches
          crawlers as "/", but going home from a miss stays client-side — the chrome stays live and the
          page transition plays instead of the whole document reloading */}
      <Link to="/{-$slug}" className="text-accent underline underline-offset-4">
        {homeLabel}
      </Link>
    </section>
  );
}
