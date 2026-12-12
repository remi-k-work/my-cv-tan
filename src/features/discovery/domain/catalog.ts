// services, features, and other libraries
import { Array } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { experienceScreenshots } from "@/features/experience/domain/images";
import { experienceListing } from "@/features/experience/domain/page-projection";
import { staticPageAddress } from "@/domain/pages";
import { isCrawlablePath } from "./crawl-policy";

// types
import type { Experience, ExperienceList } from "@/features/experience/domain/models";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

// Every advertised fixed entry passes the same crawl policy rendered by robots.txt
const pages = Array.map(Array.filter(STATIC_PAGE_PATHS, isCrawlablePath), (path) => {
  const { canonical, twinUrl } = staticPageAddress(path);
  const { label, indexSummary } = STATIC_PAGES[path];

  return { canonical, twinUrl, label: SOURCE_LOCALIZER.translate(label), summary: indexSummary };
});

const documents = Array.map(
  Array.filter(DOWNLOADABLE_DOCUMENTS, ({ path }) => isCrawlablePath(path)),
  ({ label, path }) => ({
    canonical: absoluteUrl(path),
    label: SOURCE_LOCALIZER.translate(label),
  })
);

const discoveryExperience = (experience: Experience) => {
  const { title: label, ...listing } = experienceListing(experience, SOURCE_LOCALIZER);

  return {
    ...listing,
    label,
    kind: experience.kind,
    images: Array.map(experienceScreenshots(experience.imageName), ({ src }) => src),
  };
};

export type DiscoveryExperience = ReturnType<typeof discoveryExperience>;

// One source projection feeds both Discovery formats, including image and canonical identity
export const discoveryCatalog = (experienceList: ExperienceList) => ({
  pages,
  documents,
  experiences: Array.map(experienceList, discoveryExperience),
});
