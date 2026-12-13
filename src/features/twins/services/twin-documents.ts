// services, features, and other libraries
import { Array, Context, Effect, Layer, Option, pipe } from "effect";
import { SourceData } from "@/features/data/services/source-data";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { experiencePageAddress, slugFromTwinUrl } from "@/domain/experience-address";
import { isCrawlableAddress } from "@/domain/crawl-policy";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { buildExperienceTwin } from "@/features/twins/domain/experience-twin";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";
import { cacheSuccessful } from "@/lib/cache";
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

    // The authored slug set is finite, so build and hash every Experience Twin once and look it up by slug thereafter
    const experienceBodies = yield* cacheSuccessful(
      source.experienceList.pipe(
        Effect.map(Array.filter(({ slug }) => isCrawlableAddress(experiencePageAddress(slug)))),
        Effect.flatMap((experiences) =>
          Effect.forEach(
            experiences,
            (experience) =>
              cache.encodeText(twinDocument(buildExperienceTwin(experience))).pipe(Effect.map((document) => [experience.slug, document] as const)),
            { concurrency: "unbounded" }
          )
        ),
        Effect.map((entries) => new Map(entries))
      )
    );

    const experience = (request: Request): Effect.Effect<Response> =>
      pipe(
        slugFromTwinUrl(request.url),
        Option.match({
          onNone: () => Effect.succeed(notFoundResponse(request)),
          // The map was built from the authored list, so the request and identity addresses agree
          onSome: (slug) => {
            const address = experiencePageAddress(slug);
            const response = Effect.map(experienceBodies, (bodies) =>
              Option.match(Option.fromNullishOr(bodies.get(slug)), {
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
