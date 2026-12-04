// services, features, and other libraries
import { Context, Effect, Layer, Option } from "effect";
import { staticPage } from "@/domain/pages";
import { absoluteUrl, experienceTwinPath, slugFromTwinUrl, urlPathname } from "@/domain/urls";
import { recoverUnavailableDocument } from "@/features/data/services/unavailable-document";
import { Data } from "@/features/data/services/data";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { buildContactTwin, buildEducationTwin, buildExperienceTwin, buildHomeTwin, twinDocument } from "@/features/markdown/domain/twins";
import { machineDocumentResponse } from "@/lib/http";

// types
import type { StaticPagePath } from "@/domain/models";
import type { RequiredDataError } from "@/features/data/domain/required";
import type { Twin } from "@/features/markdown/domain/twins";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { NOT_FOUND_TWIN, UNAVAILABLE_TWIN_BODY } from "@/features/markdown/domain/twins";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

const contentLocation = (path: Option.Option<string>) => Option.getOrUndefined(Option.map(path, absoluteUrl));

interface TwinDocument {
  readonly twin: Twin;
  readonly canonical: string;
  readonly twinPath: string;
}

const twinResponse = (twin: Twin, canonical: string, twinPath: string) =>
  machineDocumentResponse({ kind: "twin", outcome: "ok", body: twinDocument(twin), canonical, contentLocation: absoluteUrl(twinPath) });

const notFoundResponse = (twinPath: Option.Option<string>) =>
  machineDocumentResponse({
    kind: "twin",
    outcome: "notFound",
    body: twinDocument(NOT_FOUND_TWIN),
    contentLocation: contentLocation(twinPath),
  });

// The one Twin lifecycle: Some publishes the document, None is a 404, RequiredDataError is a 503
const serveTwin = (twinPath: string, requestPath: string, document: Effect.Effect<Option.Option<TwinDocument>, RequiredDataError>): Effect.Effect<Response> =>
  document.pipe(
    Effect.map(
      Option.match({
        onNone: () => notFoundResponse(Option.some(twinPath)),
        onSome: ({ twin, canonical, twinPath: documentPath }) => twinResponse(twin, canonical, documentPath),
      })
    ),
    recoverUnavailableDocument(`[${requestPath}]`, () =>
      machineDocumentResponse({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation: absoluteUrl(twinPath) })
    )
  );

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/markdown/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const data = yield* Data;

    const staticTwin = (path: StaticPagePath, twin: Effect.Effect<Twin, RequiredDataError>): Effect.Effect<Response> => {
      const { canonical, twinPath } = staticPage(path, SOURCE_LOCALIZER);

      return serveTwin(
        twinPath,
        twinPath,
        Effect.map(twin, (value) => Option.some({ twin: value, canonical, twinPath }))
      ).pipe(Effect.withSpan("TwinDocuments.staticPage"));
    };

    const staticPages: Record<StaticPagePath, Effect.Effect<Response>> = {
      [HOME_PATH]: staticTwin(HOME_PATH, Effect.map(data.sourceExperienceList, buildHomeTwin)),
      [EDUCATION_PATH]: staticTwin(EDUCATION_PATH, Effect.map(data.sourceEducationList, buildEducationTwin)),
      [CONTACT_PATH]: staticTwin(CONTACT_PATH, Effect.sync(buildContactTwin)),
    };

    const experienceTwin = (slug: string): Effect.Effect<Option.Option<TwinDocument>, RequiredDataError> =>
      Effect.gen(function* () {
        const experiences = yield* data.sourceExperienceList;
        const item = experienceFromList(experiences, slug);
        if (Option.isNone(item)) {
          yield* Effect.logError(`[SLUG.MD]: no experience for slug "${slug}", emitting markdown 404`);
          return Option.none();
        }

        const identity = experiencePageIdentity(item.value, SOURCE_LOCALIZER);
        return Option.some({ twin: buildExperienceTwin(identity), canonical: identity.canonical, twinPath: identity.twinPath });
      });

    const experience = (request: Request): Effect.Effect<Response> => {
      const slug = slugFromTwinUrl(request.url);

      if (Option.isNone(slug)) {
        return Effect.succeed(notFoundResponse(Option.none())).pipe(Effect.withSpan("TwinDocuments.experience"));
      }

      return serveTwin(experienceTwinPath(slug.value), urlPathname(request.url), experienceTwin(slug.value)).pipe(Effect.withSpan("TwinDocuments.experience"));
    };

    return { staticPages, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Data.layer));
}
