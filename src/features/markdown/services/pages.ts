// services, features, and other libraries
import { Effect } from "effect";
import { Datasets } from "@/features/data/services/datasets";
import { pageIndexEntry } from "@/features/markdown/domain/index-entries";
import { buildPageDocument } from "@/features/markdown/domain/twins";

// types
import type { PagePath } from "@/domain/models";
import type { RequiredDataError } from "@/features/data/domain/required";
import type { AIIndexEntry } from "@/features/markdown/domain/index-entries";
import type { MarkdownTwin, PageDocumentContent } from "@/features/markdown/domain/models";

interface PageTwin {
  readonly entry: AIIndexEntry;
  readonly document: (datasets: Datasets["Service"]) => Effect.Effect<MarkdownTwin, RequiredDataError>;
}

type LoadPageContent<P extends PagePath> = (datasets: Datasets["Service"]) => Effect.Effect<PageDocumentContent[P], RequiredDataError>;

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { DEFAULT_LANGUAGE } from "@/domain/language";

// One pipeline owns catalogue lookup, dataset loading, tracing and pure rendering for every page
const pageTwin = <P extends PagePath>(pagePath: P, load: LoadPageContent<P>): PageTwin => ({
  entry: pageIndexEntry(pagePath),
  document: Effect.fn("Markdown.page")(function* (datasets: Datasets["Service"]) {
    const content = yield* load(datasets);
    return buildPageDocument(pagePath, content);
  }),
});

// Exhaustive over PagePath; each entry declares only the datasets its pure builder actually reads
export const PAGE_TWINS = {
  [HOME_PATH]: pageTwin(HOME_PATH, (datasets) => Effect.map(datasets.experienceList(DEFAULT_LANGUAGE), (experienceList) => ({ experienceList }))),
  [EDUCATION_PATH]: pageTwin(EDUCATION_PATH, (datasets) => Effect.map(datasets.educationList(DEFAULT_LANGUAGE), (educationList) => ({ educationList }))),
  [CONTACT_PATH]: pageTwin(CONTACT_PATH, () => Effect.succeed({})),
} satisfies Record<PagePath, PageTwin>;
