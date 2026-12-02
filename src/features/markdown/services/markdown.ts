// services, features, and other libraries
import { Context, Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { recoverDataFailure } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { absoluteUrl, experienceTwinPath } from "@/domain/urls";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { twinDocument } from "@/features/markdown/domain/format";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd, NOT_FOUND_TWIN, UNAVAILABLE_MARKDOWN_BODY } from "@/features/markdown/domain/twins";
import { documentName, slugFromMdPathname } from "@/features/markdown/domain/helpers";
import { machineDocument } from "@/lib/http";

// types
import type { PagePath } from "@/domain/models";
import type { RequiredDataError } from "@/features/data/domain/required";
import type { Twin } from "@/features/markdown/domain/format";

type TwinBody = (request: Request) => Effect.Effect<Response, RequiredDataError>;
type TwinHandler = (request: Request) => Effect.Effect<Response>;

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { STATIC_PAGES } from "@/domain/pages";

const twinContentLocation = (twinPath: Option.Option<string>) => Option.getOrUndefined(Option.map(twinPath, absoluteUrl));

const respond = (twin: Twin, canonical: string, twinPath: string) =>
  machineDocument({ kind: "twin", outcome: "ok", body: twinDocument(twin), canonical, contentLocation: absoluteUrl(twinPath) });

const notFoundTwin = (slug: Option.Option<string>) =>
  machineDocument({
    kind: "twin",
    outcome: "notFound",
    body: twinDocument(NOT_FOUND_TWIN),
    contentLocation: twinContentLocation(Option.map(slug, experienceTwinPath)),
  });

// Resolve dependencies once; every Twin request still reads fresh data
export class Markdown extends Context.Service<Markdown>()("my-cv-v4-tan/features/markdown/services/Markdown", {
  make: Effect.map(Data, (data) => {
    const serveDocument = (span: string, twinPath: (request: Request) => Option.Option<string>, render: TwinBody): TwinHandler =>
      Effect.fn(span)(function* (request: Request) {
        return yield* render(request).pipe(
          recoverDataFailure(
            () => `[${documentName(request.url)}]`,
            () =>
              machineDocument({
                kind: "twin",
                outcome: "unavailable",
                body: UNAVAILABLE_MARKDOWN_BODY,
                contentLocation: twinContentLocation(twinPath(request)),
              })
          )
        );
      });

    const pageTwin = (path: PagePath, buildTwin: Effect.Effect<Twin, RequiredDataError>): TwinHandler => {
      const { twinPath } = STATIC_PAGES[path];
      const canonical = absoluteUrl(path);

      return serveDocument(
        "Markdown.page",
        () => Option.some(twinPath),
        () => Effect.map(buildTwin, (twin) => respond(twin, canonical, twinPath))
      );
    };

    const pages: Record<PagePath, TwinHandler> = {
      [HOME_PATH]: pageTwin(HOME_PATH, Effect.map(data.requiredExperienceList(DEFAULT_LANGUAGE), buildHomeMd)),
      [EDUCATION_PATH]: pageTwin(EDUCATION_PATH, Effect.map(data.requiredEducationList(DEFAULT_LANGUAGE), buildEducationMd)),
      [CONTACT_PATH]: pageTwin(CONTACT_PATH, Effect.sync(buildContactMd)),
    };

    const experience = serveDocument(
      "Markdown.experience",
      (request) => Option.map(slugFromMdPathname(request.url), experienceTwinPath),
      Effect.fnUntraced(function* (request: Request) {
        const slug = slugFromMdPathname(request.url);
        if (Option.isNone(slug)) return notFoundTwin(Option.none());

        const experiences = yield* data.requiredExperienceList(DEFAULT_LANGUAGE);
        const item = experienceFromList(experiences, slug.value);
        if (Option.isNone(item)) {
          yield* Effect.logError(`[SLUG.MD]: no experience for slug "${slug.value}", emitting markdown 404`);
          return notFoundTwin(slug);
        }

        const identity = experiencePageIdentity(item.value, SOURCE_LOCALIZER);
        return respond(buildExperienceMd(identity), identity.canonical, identity.twinPath);
      })
    );

    return { pages, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Data.layer));
}
