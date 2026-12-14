// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer, Option, pipe } from "effect";
import { SourceData } from "@/features/data/services/source-data";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { experiencePageAddress, slugFromTwinUrl } from "@/domain/experience-address";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { buildExperienceTwin } from "@/features/twins/domain/experience-twin";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";
import { staticPageAddress } from "@/domain/pages";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { StaticPagePath } from "@/domain/pages";
import type { RequiredDataError } from "@/domain/errors";
import type { EncodedMachineDocument } from "@/lib/http/machine-document-cache";
import type { MachineDocumentResponder, ServedTwin } from "@/lib/http/machine-documents";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { NOT_FOUND_TWIN_BODY, UNAVAILABLE_TWIN_BODY } from "@/features/twins/domain/twin-document";

const notFoundResponse = (request: Request, contentLocation?: string) =>
  machineDocumentResponse({
    kind: "twin",
    outcome: "notFound",
    body: NOT_FOUND_TWIN_BODY,
    contentLocation,
  })(request);

const availableDocument = (address: PageAddress, document: EncodedMachineDocument): ServedTwin => ({
  ...document,
  kind: "twin",
  outcome: "ok",
  canonical: address.canonical,
  contentLocation: address.twinUrl,
});

// Both Twin families share the 503 fallback; only Experience lookup produces a 404 response
const serveTwin = (request: Request, address: PageAddress, response: Effect.Effect<Response, RequiredDataError>) =>
  response.pipe(recoverUnavailableDocument({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation: address.twinUrl }, request));

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/twins/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const source = yield* SourceData;
    const catalog = yield* DiscoveryCatalog;
    const cache = yield* MachineDocumentCache;

    const staticTwin = (path: StaticPagePath, response: Effect.Effect<MachineDocumentResponder, RequiredDataError>) => {
      const address = staticPageAddress(path);

      return (request: Request) =>
        serveTwin(
          request,
          address,
          Effect.map(response, (respond) => respond(request))
        ).pipe(Effect.withSpan("TwinDocuments.staticPage", { attributes: { path } }));
    };

    const homeResponse = yield* cache.cacheResponse(
      catalog.read,
      (discovery) => twinDocument(buildHomeTwin(discovery)),
      (document) => availableDocument(staticPageAddress(HOME_PATH), document)
    );
    const educationResponse = yield* cache.cacheResponse(
      source.educationList,
      (educationList) => twinDocument(buildEducationTwin(educationList)),
      (document) => availableDocument(staticPageAddress(EDUCATION_PATH), document)
    );
    // The invariant contact body needs one encoding, hash and response envelope, not a memoized Effect around an already-succeeding value
    const contactDocument = yield* cache.encodeText(twinDocument(buildContactTwin()));
    const contactResponse = machineDocumentResponse(availableDocument(staticPageAddress(CONTACT_PATH), contactDocument));

    const home = staticTwin(HOME_PATH, homeResponse);
    const education = staticTwin(EDUCATION_PATH, educationResponse);
    const contact = staticTwin(CONTACT_PATH, Effect.succeed(contactResponse));

    // Cache only requested responses by slug; immediate miss expiry and bounded capacity limit arbitrary URL state
    const experienceResponses = yield* Cache.makeWith(
      (slug: string) =>
        catalog.read.pipe(
          Effect.map(({ experiencesBySlug }) => Option.fromNullishOr(experiencesBySlug.get(slug))),
          Effect.flatMap(
            Option.match({
              onNone: () => Effect.succeedNone,
              onSome: ({ experience }) =>
                cache.encodeText(twinDocument(buildExperienceTwin(experience))).pipe(
                  Effect.map((document) => machineDocumentResponse(availableDocument(experiencePageAddress(slug), document))),
                  Effect.asSome
                ),
            })
          )
        ),
      {
        capacity: 100,
        timeToLive: (exit) => (Exit.isSuccess(exit) && Option.isSome(exit.value) ? Duration.infinity : Duration.zero),
      }
    );

    const experience = (request: Request): Effect.Effect<Response> =>
      pipe(
        slugFromTwinUrl(request.url),
        Option.match({
          onNone: () => Effect.succeed(notFoundResponse(request)),
          // The accepted catalog record and request share the same authored slug and identity address
          onSome: (slug) => {
            const address = experiencePageAddress(slug);
            const response = Effect.map(
              Cache.get(experienceResponses, slug),
              Option.match({
                onNone: () => notFoundResponse(request, address.twinUrl),
                onSome: (respond) => respond(request),
              })
            );

            return serveTwin(request, address, response);
          },
        }),
        Effect.withSpan("TwinDocuments.experience")
      );

    return { home, education, contact, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
