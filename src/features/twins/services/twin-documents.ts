// services, features, and other libraries
import { Context, Effect, Layer, Option, pipe } from "effect";
import { Digest } from "effect/crypto";
import { Data } from "@/features/data/services/data";
import { requireData } from "@/features/data/domain/required";
import { experiencePageAddress, slugFromTwinUrl } from "@/domain/experience-address";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { buildExperienceTwin } from "@/features/twins/domain/experience-twin";
import { twinDocument } from "@/features/twins/domain/twin-document";
import {
  cacheMachineDocumentBody,
  cacheMachineDocumentText,
  machineDocumentResponse,
  machineDocumentText,
  recoverUnavailableDocument,
} from "@/lib/http/machine-documents";
import { staticPageAddress } from "@/domain/pages";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { StaticPagePath } from "@/domain/pages";
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentText } from "@/lib/http/machine-documents";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { NOT_FOUND_TWIN_BODY, UNAVAILABLE_TWIN_BODY } from "@/features/twins/domain/twin-document";

const notFoundResponse = (contentLocation?: string) =>
  machineDocumentResponse({
    kind: "twin",
    outcome: "notFound",
    body: NOT_FOUND_TWIN_BODY,
    contentLocation,
  });

// The one Twin lifecycle: Some publishes the document, None is a 404, RequiredDataError is a 503
const serveTwin = (address: PageAddress, body: Effect.Effect<Option.Option<MachineDocumentText>, RequiredDataError>): Effect.Effect<Response> => {
  const contentLocation = address.twinUrl;

  return body.pipe(
    Effect.map(
      Option.match({
        onNone: () => notFoundResponse(contentLocation),
        onSome: ({ body, etag }) => machineDocumentResponse({ kind: "twin", outcome: "ok", body, canonical: address.canonical, contentLocation }, etag),
      })
    ),
    recoverUnavailableDocument({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation })
  );
};

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/twins/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const data = yield* Data;
    const digest = yield* Digest.Digest;

    // Machine documents are English-only; derive the required source reads here so Data keeps one read family
    const sourceExperiences = yield* cacheMachineDocumentBody(requireData(data.experienceList(SOURCE_LANGUAGE), "experience list"));
    const sourceEducation = yield* cacheMachineDocumentBody(requireData(data.educationList(SOURCE_LANGUAGE), "education list"));

    const staticTwin = (path: StaticPagePath, body: Effect.Effect<MachineDocumentText, RequiredDataError>): Effect.Effect<Response> =>
      serveTwin(staticPageAddress(path), Effect.asSome(body)).pipe(Effect.withSpan("TwinDocuments.staticPage", { attributes: { path } }));

    const homeBody = yield* cacheMachineDocumentText(digest, sourceExperiences.pipe(Effect.map(buildHomeTwin), Effect.map(twinDocument)));
    const educationBody = yield* cacheMachineDocumentText(digest, sourceEducation.pipe(Effect.map(buildEducationTwin), Effect.map(twinDocument)));
    const contactBody = yield* cacheMachineDocumentText(
      digest,
      Effect.sync(() => twinDocument(buildContactTwin()))
    );

    const home = staticTwin(HOME_PATH, homeBody);
    const education = staticTwin(EDUCATION_PATH, educationBody);
    const contact = staticTwin(CONTACT_PATH, contactBody);

    // The authored slug set is finite, so build and hash every Experience Twin once and look it up by slug thereafter
    const experienceBodies = yield* cacheMachineDocumentBody(
      sourceExperiences.pipe(
        Effect.flatMap((experiences) =>
          Effect.forEach(experiences, (experience) =>
            machineDocumentText(digest, twinDocument(buildExperienceTwin(experience))).pipe(Effect.map((document) => [experience.slug, document] as const))
          )
        ),
        Effect.map((entries) => new Map(entries))
      )
    );

    const experience = (request: Request): Effect.Effect<Response> =>
      pipe(
        slugFromTwinUrl(request.url),
        Option.match({
          onNone: () => Effect.succeed(notFoundResponse()),
          // The map was built from the authored list, so the request and identity addresses agree
          onSome: (slug) =>
            serveTwin(
              experiencePageAddress(slug),
              Effect.map(experienceBodies, (bodies) => Option.fromNullishOr(bodies.get(slug)))
            ),
        }),
        Effect.withSpan("TwinDocuments.experience")
      );

    return { home, education, contact, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
