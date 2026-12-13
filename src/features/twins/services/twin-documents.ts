// services, features, and other libraries
import { Array, Cache, Context, Duration, Effect, Exit, Layer, Option, pipe } from "effect";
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

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { NOT_FOUND_TWIN_BODY, UNAVAILABLE_TWIN_BODY } from "@/features/twins/domain/twin-document";

const notFoundResponse = (request: Request, contentLocation?: string) =>
  machineDocumentResponse(
    {
      kind: "twin",
      outcome: "notFound",
      body: NOT_FOUND_TWIN_BODY,
      contentLocation,
    },
    request
  );

const availableResponse = (request: Request, address: PageAddress, document: EncodedMachineDocument) =>
  machineDocumentResponse({ ...document, kind: "twin", outcome: "ok", canonical: address.canonical, contentLocation: address.twinUrl }, request);

// Both Twin families share the 503 fallback; only Experience lookup produces a 404 response
const serveTwin = (request: Request, address: PageAddress, response: Effect.Effect<Response, RequiredDataError>) =>
  response.pipe(recoverUnavailableDocument({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation: address.twinUrl }, request));

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/twins/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const source = yield* SourceData;
    const catalog = yield* DiscoveryCatalog;
    const cache = yield* MachineDocumentCache;

    const staticTwin = (path: StaticPagePath, body: Effect.Effect<EncodedMachineDocument, RequiredDataError>) => {
      const address = staticPageAddress(path);

      return (request: Request) =>
        serveTwin(
          request,
          address,
          Effect.map(body, (document) => availableResponse(request, address, document))
        ).pipe(Effect.withSpan("TwinDocuments.staticPage", { attributes: { path } }));
    };

    const homeBody = yield* cache.cacheText(catalog.read.pipe(Effect.map(buildHomeTwin), Effect.map(twinDocument)));
    const educationBody = yield* cache.cacheText(source.educationList.pipe(Effect.map(buildEducationTwin), Effect.map(twinDocument)));
    // The invariant contact body needs one encoding and hash, not a memoized Effect around an already-succeeding value
    const contactBody = yield* cache.encodeText(twinDocument(buildContactTwin()));

    const home = staticTwin(HOME_PATH, homeBody);
    const education = staticTwin(EDUCATION_PATH, educationBody);
    const contact = staticTwin(CONTACT_PATH, Effect.succeed(contactBody));

    // Cache only requested bodies by slug; immediate miss expiry and bounded capacity limit arbitrary URL state
    const experienceBodies = yield* Cache.makeWith(
      (slug: string) =>
        catalog.read.pipe(
          Effect.map(({ experiences }) => Array.findFirst(experiences, ({ experience }) => experience.slug === slug)),
          Effect.flatMap(
            Option.match({
              onNone: () => Effect.succeedNone,
              onSome: ({ experience }) => cache.encodeText(twinDocument(buildExperienceTwin(experience))).pipe(Effect.asSome),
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
              Cache.get(experienceBodies, slug),
              Option.match({
                onNone: () => notFoundResponse(request, address.twinUrl),
                onSome: (document) => availableResponse(request, address, document),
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
