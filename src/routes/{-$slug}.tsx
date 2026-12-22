// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { Option } from "effect";
import { useGT, useMessages } from "gt-tanstack-start";
import { loaderIndex } from "@/loaders/pages";
import { runRouteHead } from "@/features/document-head/run-head";
import { experiencePageAddress } from "@/domain/experience-address";
import { experienceHeadline } from "@/features/experience/domain/helpers";
import { staticPageAddress } from "@/domain/pages";

// components
import { PageTitle } from "@/ui/page-title";
import { PageGrid } from "@/ui/page-grid";
import { SliderPanel } from "@/features/experience/ui/slider-panel";
import { ExperienceDetails } from "@/features/experience/ui/experience-details";
import { ExperienceDetailsModal } from "@/features/modals/ui/experience-details-modal";
import { NotFoundPage } from "@/ui/not-found-page";

// types
import type { PageHighlights } from "@/features/data/domain/page-highlights";
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// constants
import { STATIC_PAGES } from "@/domain/pages";
import { HOME_PATH } from "@/domain/page-paths";

export const Route = createFileRoute("/{-$slug}")({
  notFoundComponent: NotFoundPage,
  loader: ({ params, abortController }) => loaderIndex(abortController.signal, Option.fromNullishOr(params.slug)),
  head: ({ loaderData, matches, params }) =>
    params.slug === undefined
      ? runRouteHead({
          page: loaderData?.type === "overview" ? loaderData : null,
          address: staticPageAddress(HOME_PATH),
          matches,
        })
      : runRouteHead({
          page: loaderData?.type === "experience" ? loaderData : null,
          address: experiencePageAddress(params.slug),
          matches,
        }),
  component: IndexRoutePage,
});

function IndexRoutePage() {
  const loaderData = Route.useLoaderData();

  if (loaderData.type === "overview") {
    return <HomeListPage pageHighlights={loaderData.randomPageHighlights} employment={loaderData.employment} portfolio={loaderData.portfolio} />;
  }
  return <ExperienceDetailPage experience={loaderData.experience} />;
}

function HomeListPage({ pageHighlights, employment, portfolio }: { pageHighlights: PageHighlights; employment: ExperienceList; portfolio: ExperienceList }) {
  const t = useGT();
  const m = useMessages();
  const { eyebrow, intro } = pageHighlights[HOME_PATH];
  const heading = m(STATIC_PAGES[HOME_PATH].title);

  return (
    <>
      <PageTitle heading={heading} eyebrow={eyebrow} intro={intro} />
      <PageGrid className="auto-rows-fr">
        <SliderPanel title={t`Experience`} experienceList={employment} />
        <SliderPanel title={t`Portfolio Projects`} experienceList={portfolio} />
      </PageGrid>
      <ExperienceDetailsModal />
    </>
  );
}

function ExperienceDetailPage({ experience }: { experience: Experience }) {
  const m = useMessages();
  const headline = experienceHeadline(experience, m);

  return <ExperienceDetails experience={experience} heading={headline} headingLevel={1} animated={false} />;
}
