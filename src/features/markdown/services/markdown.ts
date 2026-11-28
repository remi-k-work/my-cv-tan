// services, features, and other libraries
import { Context, Effect, Layer, Option, Record } from "effect";
import { Datasets } from "@/features/data/services/datasets";
import { recoverDataFailure } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { experienceMarkdownPath } from "@/domain/urls";
import { experienceSeo } from "@/features/experience/domain/seo";
import { buildNotFoundMd, unavailableMarkdownBody } from "@/features/markdown/domain/fallback";
import { twinDocument } from "@/features/markdown/domain/format";
import { buildExperienceMd } from "@/features/markdown/domain/twins";
import { documentName, slugFromMdPathname } from "./request";
import { mdNotFoundResponse, mdResponse, mdUnavailableResponse } from "./responses";

// types
import type { PagePath } from "@/domain/models";
import type { RequiredDataError } from "@/features/data/domain/required";
import type { MarkdownTwin } from "@/features/markdown/domain/models";

type DocumentBody = (request: Request) => Effect.Effect<Response, RequiredDataError>;
type Document = (request: Request) => Effect.Effect<Response>;

// constants
import { DEFAULT_LANGUAGE } from "@/domain/constants";
import { PAGE_TWINS } from "./pages";

const respond = (twin: MarkdownTwin, canonical: string, markdownPath: string) => mdResponse({ body: twinDocument(twin), canonical, markdownPath });

const notFoundTwin = (slug: Option.Option<string>) => mdNotFoundResponse(twinDocument(buildNotFoundMd({ slug })), Option.map(slug, experienceMarkdownPath));

// Resolve dependencies once; every document request still reads fresh data
export class Markdown extends Context.Service<
  Markdown,
  {
    readonly page: (pagePath: PagePath) => Document;
    readonly experience: Document;
  }
>()("my-cv-v4-tan/features/markdown/services/Markdown") {
  static readonly layer = Layer.effect(
    Markdown,
    Effect.gen(function* () {
      const datasets = yield* Datasets;

      const serveDocument = (markdownPath: (request: Request) => Option.Option<string>, render: DocumentBody): Document =>
        Effect.fn("Markdown.document")(function* (request: Request) {
          return yield* render(request).pipe(
            recoverDataFailure(
              () => `[${documentName(request.url)}]`,
              () => mdUnavailableResponse(unavailableMarkdownBody(), markdownPath(request))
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

          const document = experienceSeo({ experience: item.value, preferredLanguage: DEFAULT_LANGUAGE });
          return respond(buildExperienceMd({ seo: document }), document.canonical, document.markdownPath);
        })
      );

      return Markdown.of({
        page: (pagePath: PagePath) => pages[pagePath],
        experience,
      });
    })
  );
}
