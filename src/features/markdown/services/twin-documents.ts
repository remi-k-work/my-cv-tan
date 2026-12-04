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

const twinResponse = (twin: Twin, canonical: string, twinPath: string) =>
  machineDocumentResponse({ kind: "twin", outcome: "ok", body: twinDocument(twin), canonical, contentLocation: absoluteUrl(twinPath) });

const notFoundResponse = (twinPath: Option.Option<string>) =>
  machineDocumentResponse({
    kind: "twin",
    outcome: "notFound",
    body: twinDocument(NOT_FOUND_TWIN),
    contentLocation: contentLocation(twinPath),
  });

const recoverTwin = (twinPath: Option.Option<string>, requestPath: string) =>
  recoverUnavailableDocument(`[${requestPath}]`, () =>
    machineDocumentResponse({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation: contentLocation(twinPath) })
  );

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/markdown/services/TwinDocuments", {
  make: Effect.map(Data, (data) => {
    const staticTwin = (path: StaticPagePath, twin: Effect.Effect<Twin, RequiredDataError>): Effect.Effect<Response> => {
      const { canonical, twinPath } = staticPage(path, SOURCE_LOCALIZER);

      return twin.pipe(
        Effect.map((value) => twinResponse(value, canonical, twinPath)),
        recoverTwin(Option.some(twinPath), twinPath),
        Effect.withSpan("TwinDocuments.staticPage")
      );
    };

    const staticPages: Record<StaticPagePath, Effect.Effect<Response>> = {
      [HOME_PATH]: staticTwin(HOME_PATH, Effect.map(data.sourceExperienceList, buildHomeTwin)),
      [EDUCATION_PATH]: staticTwin(EDUCATION_PATH, Effect.map(data.sourceEducationList, buildEducationTwin)),
      [CONTACT_PATH]: staticTwin(CONTACT_PATH, Effect.sync(buildContactTwin)),
    };

    const experience = (request: Request): Effect.Effect<Response> => {
      const slug = slugFromTwinUrl(request.url);
      const twinPath = Option.map(slug, experienceTwinPath);

      return Effect.gen(function* () {
        if (Option.isNone(slug)) return notFoundResponse(twinPath);

        const experiences = yield* data.sourceExperienceList;
        const item = experienceFromList(experiences, slug.value);
        if (Option.isNone(item)) {
          yield* Effect.logError(`[SLUG.MD]: no experience for slug "${slug.value}", emitting markdown 404`);
          return notFoundResponse(twinPath);
        }

        const identity = experiencePageIdentity(item.value, SOURCE_LOCALIZER);
        return twinResponse(buildExperienceTwin(identity), identity.canonical, identity.twinPath);
      }).pipe(recoverTwin(twinPath, urlPathname(request.url)), Effect.withSpan("TwinDocuments.experience"));
    };

    return { staticPages, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Data.layer));
}
