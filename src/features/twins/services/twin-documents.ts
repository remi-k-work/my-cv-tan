// services, features, and other libraries
import { Context, Effect, Layer, Option, pipe } from "effect";
import { slugFromTwinUrl } from "@/domain/urls";
import { Data } from "@/features/data/services/data";
import { requireData } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { experiencePageAddress, experiencePageProjection } from "@/features/experience/domain/page-identity";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static";
import { buildExperienceTwin } from "@/features/twins/domain/experience";
import { twinDocument } from "@/features/twins/domain/document";
import { machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";
import { staticPageAddress } from "@/domain/pages";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { StaticPagePath } from "@/domain/pages";
import type { RequiredDataError } from "@/domain/errors";
import type { Twin } from "@/features/twins/domain/document";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { NOT_FOUND_TWIN, UNAVAILABLE_TWIN_BODY } from "@/features/twins/domain/document";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";

const NOT_FOUND_BODY = twinDocument(NOT_FOUND_TWIN);

const notFoundResponse = (contentLocation?: string) =>
  machineDocumentResponse({
    kind: "twin",
    outcome: "notFound",
    body: NOT_FOUND_BODY,
    contentLocation,
  });

// The one Twin lifecycle: Some publishes the document, None is a 404, RequiredDataError is a 503
const serveTwin = (address: PageAddress<string>, document: Effect.Effect<Option.Option<Twin>, RequiredDataError>): Effect.Effect<Response> => {
  const contentLocation = address.twinUrl;

  return document.pipe(
    Effect.map(
      Option.match({
        onNone: () => notFoundResponse(contentLocation),
        onSome: (twin) => machineDocumentResponse({ kind: "twin", outcome: "ok", body: twinDocument(twin), canonical: address.canonical, contentLocation }),
      })
    ),
    recoverUnavailableDocument(contentLocation, () =>
      machineDocumentResponse({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation })
    )
  );
};

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/twins/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const data = yield* Data;

    // Machine documents are English-only; derive the required source reads here so Data keeps one read family
    const sourceExperiences = requireData(data.experienceList(SOURCE_LANGUAGE), "experience list");
    const sourceEducation = requireData(data.educationList(SOURCE_LANGUAGE), "education list");

    const staticTwin = (path: StaticPagePath, twin: Effect.Effect<Twin, RequiredDataError>): Effect.Effect<Response> =>
      serveTwin(staticPageAddress(path), Effect.asSome(twin)).pipe(Effect.withSpan("TwinDocuments.staticPage", { attributes: { path } }));

    const home = staticTwin(HOME_PATH, Effect.map(sourceExperiences, buildHomeTwin));
    const education = staticTwin(EDUCATION_PATH, Effect.map(sourceEducation, buildEducationTwin));
    const contact = staticTwin(CONTACT_PATH, Effect.succeed(buildContactTwin()));

    // experienceFromList matches an exact slug, so the request address and the identity address agree
    const experienceTwin = Effect.fnUntraced(function* (slug: string) {
      const experiences = yield* sourceExperiences;
      const item = experienceFromList(experiences, slug);
      if (Option.isNone(item)) {
        yield* Effect.logError(`[SLUG.MD]: no experience for slug "${slug}", emitting markdown 404`);
        return Option.none();
      }

      const projection = experiencePageProjection(item.value, SOURCE_LOCALIZER);
      return Option.some(buildExperienceTwin(projection));
    });

    const experience = (request: Request): Effect.Effect<Response> =>
      pipe(
        slugFromTwinUrl(request.url),
        Option.match({
          onNone: () => Effect.succeed(notFoundResponse()),
          onSome: (slug) => serveTwin(experiencePageAddress(slug), experienceTwin(slug)),
        }),
        Effect.withSpan("TwinDocuments.experience")
      );

    return { home, education, contact, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
