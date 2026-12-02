// services, features, and other libraries
import { Context, Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { recoverDataFailure } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { experienceMarkdownPath } from "@/domain/urls";
import { sourceExperienceSeo } from "@/features/experience/domain/seo";
import { twinDocument } from "@/features/markdown/format";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd } from "@/features/markdown/twins";
import { pageIndexEntry } from "@/features/markdown/index-entries";
import { documentName, slugFromMdPathname } from "@/features/markdown/helpers";
import { mdNotFoundResponse, mdResponse, mdUnavailableResponse } from "@/lib/http";

// types
import type { PagePath } from "@/domain/models";
import type { RequiredDataError } from "@/features/data/domain/required";
import type { AIIndexEntry } from "@/features/markdown/index-entries";
import type { MarkdownTwin } from "@/features/markdown/models";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { EducationList } from "@/features/education/domain/models";

type TwinBody = (request: Request) => Effect.Effect<Response, RequiredDataError>;
type TwinHandler = (request: Request) => Effect.Effect<Response>;

type PageContent<P extends PagePath> = P extends typeof HOME_PATH
  ? { readonly experienceList: ExperienceList }
  : P extends typeof EDUCATION_PATH
    ? { readonly educationList: EducationList }
    : void;

interface PageTwin<P extends PagePath> {
  readonly entry: AIIndexEntry;
  readonly read: (data: Data["Service"]) => Effect.Effect<PageContent<P>, RequiredDataError>;
  readonly build: (content: PageContent<P>) => MarkdownTwin;
}

type PageTwins = { readonly [P in PagePath]: PageTwin<P> };

// constants
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { NOT_FOUND_TWIN, UNAVAILABLE_MARKDOWN_BODY } from "@/features/markdown/twins";

const PAGE_TWINS: PageTwins = {
  [HOME_PATH]: {
    entry: pageIndexEntry(HOME_PATH),
    read: (data) => Effect.map(data.requiredExperienceList(DEFAULT_LANGUAGE), (experienceList) => ({ experienceList })),
    build: ({ experienceList }) => buildHomeMd(experienceList),
  },
  [EDUCATION_PATH]: {
    entry: pageIndexEntry(EDUCATION_PATH),
    read: (data) => Effect.map(data.requiredEducationList(DEFAULT_LANGUAGE), (educationList) => ({ educationList })),
    build: ({ educationList }) => buildEducationMd(educationList),
  },
  [CONTACT_PATH]: {
    entry: pageIndexEntry(CONTACT_PATH),
    read: () => Effect.succeed({}),
    build: buildContactMd,
  },
};

const respond = (twin: MarkdownTwin, canonical: string, markdownPath: string) => mdResponse({ body: twinDocument(twin), canonical, markdownPath });
const notFoundTwin = (slug: Option.Option<string>) => mdNotFoundResponse(twinDocument(NOT_FOUND_TWIN), Option.map(slug, experienceMarkdownPath));

// Resolve dependencies once; every Twin request still reads fresh data
export class Markdown extends Context.Service<Markdown>()("my-cv-v4-tan/features/markdown/services/Markdown", {
  make: Effect.map(Data, (data) => {
    const serveDocument = (span: string, markdownPath: (request: Request) => Option.Option<string>, render: TwinBody): TwinHandler =>
      Effect.fn(span)(function* (request: Request) {
        return yield* render(request).pipe(
          recoverDataFailure(
            () => `[${documentName(request.url)}]`,
            () => mdUnavailableResponse(UNAVAILABLE_MARKDOWN_BODY, markdownPath(request))
          )
        );
      });

    const pageDocument = <P extends PagePath>(twin: PageTwin<P>): TwinHandler =>
      serveDocument(
        "Markdown.page",
        () => Option.some(twin.entry.mdHref),
        Effect.fnUntraced(function* () {
          const content = yield* twin.read(data);
          return respond(twin.build(content), twin.entry.canonical, twin.entry.mdHref);
        })
      );

    const pages: Record<PagePath, TwinHandler> = {
      [HOME_PATH]: pageDocument(PAGE_TWINS[HOME_PATH]),
      [EDUCATION_PATH]: pageDocument(PAGE_TWINS[EDUCATION_PATH]),
      [CONTACT_PATH]: pageDocument(PAGE_TWINS[CONTACT_PATH]),
    };

    const experience = serveDocument(
      "Markdown.experience",
      (request) => Option.map(slugFromMdPathname(request.url), experienceMarkdownPath),
      Effect.fnUntraced(function* (request: Request) {
        const slug = slugFromMdPathname(request.url);
        if (Option.isNone(slug)) return notFoundTwin(Option.none());

        const experiences = yield* data.requiredExperienceList(DEFAULT_LANGUAGE);
        const item = experienceFromList(experiences, slug.value);
        if (Option.isNone(item)) {
          yield* Effect.logError(`[SLUG.MD]: no experience for slug "${slug.value}", emitting markdown 404`);
          return notFoundTwin(slug);
        }

        const document = sourceExperienceSeo(item.value);
        return respond(buildExperienceMd(document), document.canonical, document.markdownPath);
      })
    );

    return { pages, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Data.layer));
}
