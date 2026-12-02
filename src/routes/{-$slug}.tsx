// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { Option } from "effect";
import { useGT, useLocale, useMessages } from "gt-tanstack-start";
import { loaderIndex } from "@/loaders/pages";
import { runRouteHead } from "@/features/document-head/run-head";
import { experienceHead, homeHead } from "@/features/document-head/domain/page-head";
import { experienceHeadline, partitionExperiences } from "@/features/experience/domain/helpers";
import { preferredLanguageFromLocale } from "@/domain/language";
import { experiencePath } from "@/domain/urls";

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
import { HOME_PATH } from "@/domain/constants";
import { STATIC_PAGES } from "@/domain/pages";

export const Route = createFileRoute("/{-$slug}")({
  notFoundComponent: NotFoundPage,
  loader: ({ params, abortController }) => loaderIndex(Option.fromNullishOr(params.slug), abortController.signal),
  head: ({ loaderData, matches, match, params }) =>
    runRouteHead({
      loaderData,
      matches,
      matchStatus: match.status,
      fallbackPath: params.slug ? experiencePath(params.slug) : HOME_PATH,
      build: (data, localizer) => {
        if (data.type === "experience") return experienceHead({ experience: data.experience, ...localizer });
        return homeHead({ experienceList: data.experienceList, ...localizer });
      },
    }),
  component: IndexRoutePage,
});

function IndexRoutePage() {
  const loaderData = Route.useLoaderData();

  if (loaderData.type === "list") return <HomeListPage pageHighlights={loaderData.randomPageHighlights} experienceList={loaderData.experienceList} />;
  return <ExperienceDetailPage experience={loaderData.experience} />;
}

function HomeListPage({ pageHighlights, experienceList }: { pageHighlights: PageHighlights; experienceList: ExperienceList }) {
  const gt = useGT();
  const m = useMessages();
  const { eyebrow, intro } = pageHighlights[HOME_PATH];
  const heading = m(STATIC_PAGES[HOME_PATH].copy.heading);

  const [employmentHistory, portfolioProjects] = partitionExperiences(experienceList);

  return (
    <>
      <PageTitle heading={heading} eyebrow={eyebrow} intro={intro} />
      <PageGrid className="auto-rows-fr">
        <SliderPanel title={gt("Experience")} experienceList={employmentHistory} />
        <SliderPanel title={gt("Portfolio Projects")} experienceList={portfolioProjects} />
      </PageGrid>
      <ExperienceDetailsModal />
    </>
  );
}

function ExperienceDetailPage({ experience }: { experience: Experience }) {
  const m = useMessages();
  const locale = useLocale();
  const headline = experienceHeadline(experience, { language: preferredLanguageFromLocale(locale), translate: m });

  return <ExperienceDetails experience={experience} heading={headline} headingLevel={1} />;
}
