// The Markdown service: the twin routes bind it directly. One record declares each page twin's
// catalogue entry, the datasets it reads and the pure builder that renders it, so a page is
// declared once and every route follows from it.

// services, features, and other libraries
import { Context, Effect, Layer, Option, Record } from "effect";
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

type TwinBody = (request: Request) => Effect.Effect<Response, RequiredDataError>;
type TwinHandler = (request: Request) => Effect.Effect<Response>;

// One page twin: the entry every discovery surface reads, and the document the route serves
interface PageTwin {
  readonly entry: AIIndexEntry;
  readonly document: (datasets: Datasets["Service"]) => Effect.Effect<MarkdownTwin, RequiredDataError>;
}

// constants
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";

// `satisfies` keeps the record exhaustive, so a page path added to the catalogue fails the build
// until it is declared here; each entry declares only the datasets its builder actually reads.
export const PAGE_TWINS = {
  [HOME_PATH]: {
    entry: pageIndexEntry(HOME_PATH),
    document: Effect.fn("Markdown.page")(function* (datasets: Datasets["Service"]) {
      const experienceList = yield* datasets.experienceList(DEFAULT_LANGUAGE);

      return buildHomeMd({ experienceList });
    }),
  },
  [EDUCATION_PATH]: {
    entry: pageIndexEntry(EDUCATION_PATH),
    document: Effect.fn("Markdown.page")(function* (datasets: Datasets["Service"]) {
      const educationList = yield* datasets.educationList(DEFAULT_LANGUAGE);

      return buildEducationMd({ educationList });
    }),
  },
  [CONTACT_PATH]: {
    entry: pageIndexEntry(CONTACT_PATH),
    // The contact page reads no portfolio dataset, but it is still a document, not an empty one.
    // The parameter is the record's uniform signature; this builder simply never asks for data.
    document: Effect.fn("Markdown.page")((_datasets: Datasets["Service"]) => Effect.succeed(buildContactMd({}))),
  },
} satisfies Record<PagePath, PageTwin>;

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

      const pages = Record.map(PAGE_TWINS, (twin) =>
        serveDocument(
          () => Option.some(twin.entry.mdHref),
          () => Effect.map(twin.document(datasets), (document) => respond(document, twin.entry.canonical, twin.entry.mdHref))
        )
      );

      const experience = serveDocument(
        (request) => Option.map(slugFromMdPathname(request.url), experienceMarkdownPath),
        Effect.fn("Markdown.experience")(function* (request: Request) {
          const slug = slugFromMdPathname(request.url);
          // Reject malformed addresses before reading the portfolio dataset.
          if (Option.isNone(slug)) return notFoundTwin(Option.none());

          const experiences = yield* datasets.experienceList(DEFAULT_LANGUAGE);
          const item = experienceFromList(experiences, slug.value);
          if (Option.isNone(item)) {
            yield* Effect.logDebug(`[SLUG.MD]: no experience for slug "${slug.value}", emitting markdown 404`);
            return notFoundTwin(slug);
          }

          const document = experienceSourceSeo(item.value);
          return respond(buildExperienceMd({ seo: document }), document.canonical, document.markdownPath);
        })
      );

      return Markdown.of({
        pages,
        experience,
      });
    })
  );
}