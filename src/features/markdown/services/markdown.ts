// services, features, and other libraries
import { Context, Effect, Layer, Option } from "effect";
import { Datasets } from "@/features/data/services/datasets";
import { recoverDataFailure } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { experienceMarkdownPath } from "@/domain/urls";
import { experienceSourceSeo } from "@/features/experience/domain/seo";
import { twinDocument } from "@/features/markdown/format";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd, NOT_FOUND_TWIN, UNAVAILABLE_MARKDOWN_BODY } from "@/features/markdown/twins";
import { pageIndexEntry } from "@/features/markdown/index-entries";
import { documentName, slugFromMdPathname } from "../request";
import { mdNotFoundResponse, mdResponse, mdUnavailableResponse } from "@/lib/http";

// types
import type { PagePath } from "@/domain/models";
import type { RequiredDataError } from "@/features/data/domain/required";
import type { AIIndexEntry } from "@/features/markdown/index-entries";
import type { MarkdownTwin } from "@/features/markdown/models";
import type { ContactMdInput, EducationMdInput, HomeMdInput } from "@/features/markdown/twins";

type TwinBody = (request: Request) => Effect.Effect<Response, RequiredDataError>;
type TwinHandler = (request: Request) => Effect.Effect<Response>;

// The datasets one page twin reads; the contact page reads none, so its content is the empty record
type PageContent<P extends PagePath> = P extends typeof HOME_PATH ? HomeMdInput : P extends typeof EDUCATION_PATH ? EducationMdInput : ContactMdInput;

// One page twin: the entry every discovery surface reads, the datasets it reads them from, and the pure builder that renders them
interface PageTwin<P extends PagePath> {
  readonly entry: AIIndexEntry;
  readonly read: (datasets: Datasets["Service"]) => Effect.Effect<PageContent<P>, RequiredDataError>;
  readonly build: (content: PageContent<P>) => MarkdownTwin;
}

// Annotating with the mapped type rather than `satisfies`-ing one widened shape keeps the record exhaustive and per-page
type PageTwins = { readonly [P in PagePath]: PageTwin<P> };

// constants
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";

export const PAGE_TWINS: PageTwins = {
  [HOME_PATH]: {
    entry: pageIndexEntry(HOME_PATH),
    read: (datasets) => Effect.map(datasets.experienceList(DEFAULT_LANGUAGE), (experienceList) => ({ experienceList })),
    build: buildHomeMd,
  },
  [EDUCATION_PATH]: {
    entry: pageIndexEntry(EDUCATION_PATH),
    read: (datasets) => Effect.map(datasets.educationList(DEFAULT_LANGUAGE), (educationList) => ({ educationList })),
    build: buildEducationMd,
  },
  [CONTACT_PATH]: {
    entry: pageIndexEntry(CONTACT_PATH),
    // The contact page reads no portfolio dataset, but it is still a document, not an empty one
    read: () => Effect.succeed({}),
    build: buildContactMd,
  },
};

const respond = (twin: MarkdownTwin, canonical: string, markdownPath: string) => mdResponse({ body: twinDocument(twin), canonical, markdownPath });
const notFoundTwin = (slug: Option.Option<string>) => mdNotFoundResponse(twinDocument(NOT_FOUND_TWIN), Option.map(slug, experienceMarkdownPath));

// Resolve dependencies once; every document request still reads fresh data
export class Markdown extends Context.Service<
  Markdown,
  {
    readonly pages: Record<PagePath, TwinHandler>;
    readonly experience: TwinHandler;
  }
>()("my-cv-v4-tan/features/markdown/services/Markdown") {
  static readonly layer = Layer.effect(
    Markdown,
    Effect.gen(function* () {
      const datasets = yield* Datasets;

      const serveDocument = (markdownPath: (request: Request) => Option.Option<string>, render: TwinBody): TwinHandler =>
        Effect.fn("Markdown.document")(function* (request: Request) {
          return yield* render(request).pipe(
            recoverDataFailure(
              () => `[${documentName(request.url)}]`,
              () => mdUnavailableResponse(UNAVAILABLE_MARKDOWN_BODY, markdownPath(request))
            )
          );
        });

      // Generic over the page so each keeps its own content shape
      const pageDocument = <P extends PagePath>(twin: PageTwin<P>): TwinHandler =>
        serveDocument(
          () => Option.some(twin.entry.mdHref),
          Effect.fn("Markdown.page")(function* () {
            const content = yield* twin.read(datasets);

            return respond(twin.build(content), twin.entry.canonical, twin.entry.mdHref);
          })
        );

      const pages: Record<PagePath, TwinHandler> = {
        [HOME_PATH]: pageDocument(PAGE_TWINS[HOME_PATH]),
        [EDUCATION_PATH]: pageDocument(PAGE_TWINS[EDUCATION_PATH]),
        [CONTACT_PATH]: pageDocument(PAGE_TWINS[CONTACT_PATH]),
      };

      const experience = serveDocument(
        (request) => Option.map(slugFromMdPathname(request.url), experienceMarkdownPath),
        Effect.fn("Markdown.experience")(function* (request: Request) {
          const slug = slugFromMdPathname(request.url);
          // Reject malformed addresses before reading the portfolio dataset
          if (Option.isNone(slug)) return notFoundTwin(Option.none());

          const experiences = yield* datasets.experienceList(DEFAULT_LANGUAGE);
          const item = experienceFromList(experiences, slug.value);
          if (Option.isNone(item)) {
            yield* Effect.logError(`[SLUG.MD]: no experience for slug "${slug.value}", emitting markdown 404`);
            return notFoundTwin(slug);
          }

          const document = experienceSourceSeo(item.value);
          return respond(buildExperienceMd({ seo: document }), document.canonical, document.markdownPath);
        })
      );

      return Markdown.of({ pages, experience });
    })
  );
}
