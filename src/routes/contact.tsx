// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { useMessages } from "gt-tanstack-start";
import { loaderContact } from "@/loaders/pages";
import { runRouteHead } from "@/features/document-head/run-head";
import { pageHead } from "@/features/document-head/domain/page-head";
import { staticPageAddress } from "@/domain/pages";

// components
import { ContactForm } from "@/features/contact-me/ui/contact-form";
import { ContactMap } from "@/features/contact-me/ui/contact-map";
import { PageGrid } from "@/ui/page-grid";
import { PagePanel } from "@/ui/page-panel";
import { PageTitle } from "@/ui/page-title";

// constants
import { CONTACT_PATH, STATIC_PAGES } from "@/domain/pages";

export const Route = createFileRoute("/contact")({
  loader: ({ abortController }) => loaderContact(abortController.signal),
  head: ({ loaderData, matches }) => {
    const address = staticPageAddress(CONTACT_PATH);

    return runRouteHead({
      page: loaderData,
      matches,
      address,
      build: (page, localizer, address) => pageHead({ ...page, address, ...localizer }),
    });
  },
  component: ContactPage,
});

function ContactPage() {
  const m = useMessages();
  const { randomPageHighlights } = Route.useLoaderData();
  const { eyebrow, intro } = randomPageHighlights[CONTACT_PATH];
  const heading = m(STATIC_PAGES[CONTACT_PATH].title);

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
