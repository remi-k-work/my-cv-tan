// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { useMessages } from "gt-tanstack-start";
import { loaderContact } from "@/loaders/pages";
import { runRouteHead } from "@/features/document-head/run-head";
import { contactHead } from "@/features/document-head/domain/page-head";

// components
import { ContactForm } from "@/features/contact-me/ui/contact-form";
import { ContactMap } from "@/features/contact-me/ui/contact-map";
import { PageGrid } from "@/ui/page-grid";
import { PagePanel } from "@/ui/page-panel";
import { PageTitle } from "@/ui/page-title";

// constants
import { CONTACT_PATH } from "@/domain/constants";
import { STATIC_PAGES } from "@/domain/pages";

export const Route = createFileRoute("/contact")({
  loader: ({ abortController }) => loaderContact(abortController.signal),
  head: ({ loaderData, matches, match }) =>
    runRouteHead({
      loaderData,
      matches,
      matchStatus: match.status,
      fallbackPath: CONTACT_PATH,
      build: (_data, localizer) => contactHead(localizer),
    }),
  component: ContactPage,
});

function ContactPage() {
  const m = useMessages();
  const { randomPageHighlights } = Route.useLoaderData();
  const { eyebrow, intro } = randomPageHighlights[CONTACT_PATH];
  const heading = m(STATIC_PAGES[CONTACT_PATH].copy.heading);

  return (
    <>
      <PageTitle heading={heading} eyebrow={eyebrow} intro={intro} />
      <PageGrid className="auto-rows-fr">
        <PagePanel>
          <ContactForm />
        </PagePanel>
        <PagePanel>
          <ContactMap />
        </PagePanel>
      </PageGrid>
    </>
  );
}
