// react
import { useId } from "react";

// services, features, and other libraries
import { useLocale } from "gt-tanstack-start";
import { translateFor } from "@/lib/gt-translations";
import { preferredLanguageFromLocale } from "@/domain/language";

// constants
import { HOME_PATH } from "@/domain/constants";
import { STATIC_PAGES } from "@/domain/pages";
import { NOT_FOUND_COPY } from "@/domain/site";

export function NotFoundPage() {
  const headingId = useId();
  const preferredLanguage = preferredLanguageFromLocale(useLocale());
  // The <head> publishes the same two strings for this same document, so the page reads them from
  // the error-document declaration instead of restating them where a crawler cannot see them
  const localize = translateFor(preferredLanguage);
  const heading = localize(NOT_FOUND_COPY.title);
  const explanation = localize(NOT_FOUND_COPY.description);
  // The link back home is nav chrome: it reuses the home page's catalogue label, so the trail, the
  // header nav and this escape link all name the same destination exactly alike
  const homeLabel = localize(STATIC_PAGES[HOME_PATH].label);

  return (
    <section aria-labelledby={headingId} className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 py-12 text-center">
      <h1 id={headingId} className="text-3xl">
        {heading}
      </h1>
      <p>{explanation}</p>
      <a href="/" className="text-accent underline underline-offset-4">
        {homeLabel}
      </a>
    </section>
  );
}
