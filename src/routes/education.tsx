// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { useMessages } from "gt-tanstack-start";
import { loaderEducation } from "@/loaders/pages";
import { runRouteHead } from "@/features/document-head/run-head";
import { educationHead } from "@/features/document-head/domain/page-head";

// components
import { Certificates } from "@/features/education/ui/certificates";
import { Education } from "@/features/education/ui/education";
import { PageGrid } from "@/ui/page-grid";
import { PagePanel } from "@/ui/page-panel";
import { PageTitle } from "@/ui/page-title";

// constants
import { EDUCATION_PATH } from "@/domain/constants";
import { STATIC_PAGES } from "@/domain/pages";

export const Route = createFileRoute("/education")({
  loader: ({ abortController }) => loaderEducation(abortController.signal),
  head: ({ loaderData, matches, match }) =>
    runRouteHead({
      loaderData,
      matches,
      matchStatus: match.status,
      fallbackPath: EDUCATION_PATH,
      build: (data, localizer) => educationHead({ educationList: data.educationList, ...localizer }),
    }),
  component: EducationPage,
});

function EducationPage() {
  const m = useMessages();
  const { randomPageHighlights, educationList } = Route.useLoaderData();
  const { eyebrow, intro } = randomPageHighlights[EDUCATION_PATH];
  const heading = m(STATIC_PAGES[EDUCATION_PATH].copy.heading);

  return (
    <>
      <PageTitle heading={heading} eyebrow={eyebrow} intro={intro} />
      <PageGrid>
        <PagePanel>
          <Certificates />
        </PagePanel>
        <PagePanel>
          <Education educationList={educationList} />
        </PagePanel>
      </PageGrid>
    </>
  );
}
