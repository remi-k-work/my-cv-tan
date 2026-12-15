// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer, Option, pipe } from "effect";
import { SourceData } from "@/features/data/services/source-data";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { experiencePageAddress } from "@/domain/experience-address";
import { slugFromTwinUrl } from "@/features/twins/domain/twin-address";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { buildExperienceTwin } from "@/features/twins/domain/experience-twin";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";
import { staticPageAddress } from "@/domain/pages";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentIdentity, MachineDocumentResponder } from "@/lib/http/machine-documents";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { NOT_FOUND_TWIN_BODY, UNAVAILABLE_TWIN_BODY } from "@/features/twins/domain/twin-document";

const NOT_FOUND_DOCUMENT = { kind: "twin", outcome: "notFound", body: NOT_FOUND_TWIN_BODY } as const;
const NOT_FOUND_RESPONSE = machineDocumentResponse(NOT_FOUND_DOCUMENT);

const notFoundResponse = (request: Request, contentLocation?: string) =>
  contentLocation === undefined ? NOT_FOUND_RESPONSE(request) : machineDocumentResponse({ ...NOT_FOUND_DOCUMENT, contentLocation })(request);

const twinResponseIdentity = ({ canonical, twinUrl }: Pick<PageAddress, "canonical" | "twinUrl">): MachineDocumentIdentity => ({
  kind: "twin",
  canonical,
  contentLocation: twinUrl,
});

const recoverTwinUnavailable = (address: PageAddress) =>
  recoverUnavailableDocument({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation: address.twinUrl });

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/twins/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const source = yield* SourceData;
    const catalog = yield* DiscoveryCatalog;
    const cache = yield* MachineDocumentCache;

    const recoverableTwin = (address: PageAddress, response: Effect.Effect<MachineDocumentResponder, RequiredDataError>) => {
      const recoverUnavailable = recoverTwinUnavailable(address);

      return (request: Request) =>
        response.pipe(
          Effect.map((respond) => respond(request)),
          recoverUnavailable(request),
          Effect.withSpan("TwinDocuments.staticPage", { attributes: { path: address.path } })
        );
    };

    const homeAddress = staticPageAddress(HOME_PATH);
    const homeResponse = yield* cache.cacheResponse(catalog.read, (discovery) => twinDocument(buildHomeTwin(discovery)), twinResponseIdentity(homeAddress));
    const educationAddress = staticPageAddress(EDUCATION_PATH);
    const educationResponse = yield* cache.cacheResponse(
      source.educationList,
      (educationList) => twinDocument(buildEducationTwin(educationList)),
      twinResponseIdentity(educationAddress)
    );
    // The invariant contact body needs one encoding, hash and response envelope, not a memoized Effect around an already-succeeding value
    const contactAddress = staticPageAddress(CONTACT_PATH);
    const contactResponse = yield* cache.prepareResponse(twinDocument(buildContactTwin()), twinResponseIdentity(contactAddress));

    const home = recoverableTwin(homeAddress, homeResponse);
    const education = recoverableTwin(educationAddress, educationResponse);
    // Contact has no data read, so its requests need neither a memoized Effect nor unavailable recovery
    const contact = (request: Request) =>
      Effect.sync(() => contactResponse(request)).pipe(Effect.withSpan("TwinDocuments.staticPage", { attributes: { path: contactAddress.path } }));

    // Cache only requested responses by slug; immediate miss expiry and bounded capacity limit arbitrary URL state
    const experienceResponses = yield* Cache.makeWith(
      (slug: string) =>
        catalog.read.pipe(
          Effect.map(({ experiencesBySlug }) => Option.fromNullishOr(experiencesBySlug.get(slug))),
          Effect.flatMap(
            Option.match({
              onNone: () => Effect.succeedNone,
              onSome: (entry) =>
                cache.prepareResponse(twinDocument(buildExperienceTwin(entry.experience, entry)), twinResponseIdentity(entry)).pipe(Effect.asSome),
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

            return response.pipe(recoverTwinUnavailable(address)(request));
          },
        }),
        Effect.withSpan("TwinDocuments.experience")
      );

    return { home, education, contact, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(MachineDocumentCache.layer), Layer.provide(SourceData.layer));
}
