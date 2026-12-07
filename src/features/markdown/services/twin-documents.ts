// services, features, and other libraries
import { Context, Effect, Layer, Option, pipe } from "effect";
import { absoluteUrl, experienceTwinPath, slugFromTwinUrl } from "@/domain/urls";
import { Data } from "@/features/data/services/data";
import { requireData } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/markdown/domain/static";
import { buildExperienceTwin } from "@/features/markdown/domain/experience";
import { twinDocument } from "@/features/markdown/domain/document";
import { machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";

// types
import type { StaticPagePath } from "@/domain/models";
import type { RequiredDataError } from "@/domain/errors";
import type { Twin } from "@/features/markdown/domain/document";

interface TwinDocument {
  readonly twin: Twin;
  readonly canonical: string;
}

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { STATIC_PAGES } from "@/domain/pages";
import { NOT_FOUND_TWIN, UNAVAILABLE_TWIN_BODY } from "@/features/markdown/domain/document";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

const notFoundResponse = (contentLocation?: string) =>
  machineDocumentResponse({
    kind: "twin",
    outcome: "notFound",
    body: twinDocument(NOT_FOUND_TWIN),
    contentLocation,
  });

// The one Twin lifecycle: Some publishes the document, None is a 404, RequiredDataError is a 503
const serveTwin = (twinPath: string, document: Effect.Effect<Option.Option<TwinDocument>, RequiredDataError>): Effect.Effect<Response> => {
  const contentLocation = absoluteUrl(twinPath);

  return document.pipe(
    Effect.map(
      Option.match({
        onNone: () => notFoundResponse(contentLocation),
        onSome: ({ twin, canonical }) => machineDocumentResponse({ kind: "twin", outcome: "ok", body: twinDocument(twin), canonical, contentLocation }),
      })
    ),
    recoverUnavailableDocument(`[${contentLocation}]`, () =>
      machineDocumentResponse({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation })
    )
  );
};

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/markdown/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const data = yield* Data;

    // Machine documents are English-only; derive the required source reads here so Data keeps one read family
    const sourceExperiences = requireData(data.experienceList(SOURCE_LANGUAGE), "experience list");
    const sourceEducation = requireData(data.educationList(SOURCE_LANGUAGE), "education list");

    const staticTwin = (path: StaticPagePath, twin: Effect.Effect<Twin, RequiredDataError>): Effect.Effect<Response> =>
      serveTwin(
        STATIC_PAGES[path].twinPath,
        Effect.map(twin, (value) => Option.some({ twin: value, canonical: absoluteUrl(path) }))
      ).pipe(Effect.withSpan("TwinDocuments.staticPage", { attributes: { path } }));

    const home = staticTwin(HOME_PATH, Effect.map(sourceExperiences, buildHomeTwin));
    const education = staticTwin(EDUCATION_PATH, Effect.map(sourceEducation, buildEducationTwin));
    const contact = staticTwin(CONTACT_PATH, Effect.sync(buildContactTwin));

    const experienceTwin = Effect.fnUntraced(function* (slug: string) {
      const experiences = yield* sourceExperiences;
      const item = experienceFromList(experiences, slug);
      if (Option.isNone(item)) {
        yield* Effect.logError(`[SLUG.MD]: no experience for slug "${slug}", emitting markdown 404`);
        return Option.none();
      }

      const identity = experiencePageIdentity(item.value, SOURCE_LOCALIZER);
      return Option.some({ twin: buildExperienceTwin(identity), canonical: identity.canonical });
    });

    const experience = (request: Request): Effect.Effect<Response> =>
      pipe(
        slugFromTwinUrl(request.url),
        Option.match({
          onNone: () => Effect.succeed(notFoundResponse()),
          onSome: (slug) => serveTwin(experienceTwinPath(slug), experienceTwin(slug)),
        }),
        Effect.withSpan("TwinDocuments.experience")
      );

    return { home, education, contact, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Data.layer));
}
