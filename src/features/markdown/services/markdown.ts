// services, features, and other libraries
import { Context, Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { recoverDataFailure } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { experienceMarkdownPath } from "@/domain/urls";
import { sourceExperiencePageIdentity } from "@/features/experience/domain/page-identity";
import { twinDocument } from "@/features/markdown/domain/format";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd } from "@/features/markdown/domain/twins";
import { pageIndexEntry } from "@/features/markdown/domain/index-entries";
import { documentName, slugFromMdPathname } from "@/features/markdown/domain/helpers";
import { mdNotFoundResponse, mdResponse, mdUnavailableResponse } from "@/lib/http";

// types
import type { PagePath } from "@/domain/models";
import type { RequiredDataError } from "@/features/data/domain/required";
import type { Twin } from "@/features/markdown/domain/models";

type TwinBody = (request: Request) => Effect.Effect<Response, RequiredDataError>;
type TwinHandler = (request: Request) => Effect.Effect<Response>;

// constants
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { NOT_FOUND_TWIN, UNAVAILABLE_MARKDOWN_BODY } from "@/features/markdown/domain/twins";

const respond = (twin: Twin, canonical: string, markdownPath: string) => mdResponse({ body: twinDocument(twin), canonical, markdownPath });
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

    const pageTwin = (path: PagePath, buildTwin: Effect.Effect<Twin, RequiredDataError>): TwinHandler => {
      const entry = pageIndexEntry(path);
      return serveDocument(
        "Markdown.page",
        () => Option.some(entry.mdHref),
        () => Effect.map(buildTwin, (twin) => respond(twin, entry.canonical, entry.mdHref))
      );
    };

    const pages: Record<PagePath, TwinHandler> = {
      [HOME_PATH]: pageTwin(HOME_PATH, Effect.map(data.requiredExperienceList(DEFAULT_LANGUAGE), buildHomeMd)),
      [EDUCATION_PATH]: pageTwin(EDUCATION_PATH, Effect.map(data.requiredEducationList(DEFAULT_LANGUAGE), buildEducationMd)),
      [CONTACT_PATH]: pageTwin(CONTACT_PATH, Effect.sync(buildContactMd)),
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

        const identity = sourceExperiencePageIdentity(item.value);
        return respond(buildExperienceMd(identity), identity.canonical, identity.markdownPath);
      })
    );

    return { pages, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Data.layer));
}
