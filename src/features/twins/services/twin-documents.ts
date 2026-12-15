// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { requireData } from "@/features/data/domain/required";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { experiencePageAddress } from "@/domain/experience-address";
import { slugFromTwinUrl } from "@/features/twins/domain/twin-address";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { buildExperienceTwin } from "@/features/twins/domain/experience-twin";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { machineDocumentResponse } from "@/lib/http/machine-documents";
import { staticPageAddress } from "@/domain/pages";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { MachineDocumentIdentity } from "@/lib/http/machine-documents";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/pages";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { NOT_FOUND_TWIN_BODY, UNAVAILABLE_TWIN_BODY } from "@/features/twins/domain/twin-document";

// Unknown slugs stay uncached; only the invariant encoded body and base envelope are shared
const respondNotFound = machineDocumentResponse({ kind: "twin", outcome: "notFound", body: NOT_FOUND_TWIN_BODY });
const notFoundResponse = (request: Request, contentLocation?: string) => {
  const response = respondNotFound(request);
  if (contentLocation !== undefined) response.headers.set("Content-Location", contentLocation);
  return response;
};

const twinResponseIdentity = ({
  canonical,
  twinUrl,
}: Pick<PageAddress, "canonical" | "twinUrl">): Extract<MachineDocumentIdentity, { readonly kind: "twin" }> => ({
  kind: "twin",
  canonical,
  contentLocation: twinUrl,
});

const unavailableTwin = (address: PageAddress) =>
  ({ kind: "twin", outcome: "unavailable", body: UNAVAILABLE_TWIN_BODY, contentLocation: address.twinUrl }) as const;

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/twins/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const data = yield* Data;
    const catalog = yield* DiscoveryCatalog;
    const cache = yield* MachineDocumentCache;

    const home = yield* cache.serveCached(
      catalog.read,
      (discovery) => twinDocument(buildHomeTwin(discovery)),
      twinResponseIdentity(staticPageAddress(HOME_PATH)),
      UNAVAILABLE_TWIN_BODY
    );
    const education = yield* cache.serveCached(
      requireData(data.educationList(SOURCE_LANGUAGE), "education list"),
      (educationList) => twinDocument(buildEducationTwin(educationList)),
      twinResponseIdentity(staticPageAddress(EDUCATION_PATH)),
      UNAVAILABLE_TWIN_BODY
    );
    // Contact has no data read, so it needs neither a memoized Effect nor unavailable recovery
    const contact = yield* cache.serveFixed(twinDocument(buildContactTwin()), twinResponseIdentity(staticPageAddress(CONTACT_PATH)));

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
      Option.match(slugFromTwinUrl(request.url), {
        onNone: () => Effect.succeed(notFoundResponse(request)),
        // The accepted catalog record and request share the same authored slug and identity address
        onSome: (slug) => {
          const address = experiencePageAddress(slug);
          const response = Effect.map(
            Cache.get(experienceResponses, slug),
            Option.match({
              onNone: () => (request: Request) => notFoundResponse(request, address.twinUrl),
              onSome: (respond) => respond,
            })
          );

          return cache.serve(response, unavailableTwin(address), request);
        },
      });

    return { home, education, contact, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(MachineDocumentCache.layer));
}
