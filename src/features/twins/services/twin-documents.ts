// services, features, and other libraries
import { Context, Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { requireData } from "@/features/data/domain/required";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { experiencePageAddress } from "@/domain/experience-address";
import { slugFromTwinUrl } from "@/features/twins/domain/twin-address";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { buildExperienceTwin } from "@/features/twins/domain/experience-twin";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { MachineDocumentLifecycle, twinIdentity, twinNotFoundResponder } from "@/lib/http/machine-document-lifecycle";
import { staticPageAddress } from "@/domain/pages";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/page-paths";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { NOT_FOUND_TWIN_BODY, UNAVAILABLE_TWIN_BODY } from "@/features/twins/domain/twin-document";

// Paths outside the Experience Twin route have no Content-Location to publish
const respondNotFound = twinNotFoundResponder({ body: NOT_FOUND_TWIN_BODY });

export class TwinDocuments extends Context.Service<TwinDocuments>()("my-cv-v4-tan/features/twins/services/TwinDocuments", {
  make: Effect.gen(function* () {
    const data = yield* Data;
    const catalog = yield* DiscoveryCatalog;
    const lifecycle = yield* MachineDocumentLifecycle;

    const home = yield* lifecycle.serveCached(
      catalog.read,
      (discovery) => twinDocument(buildHomeTwin(discovery)),
      twinIdentity(staticPageAddress(HOME_PATH)),
      UNAVAILABLE_TWIN_BODY
    );
    const education = yield* lifecycle.serveCached(
      requireData(data.educationList(SOURCE_LANGUAGE), "education list"),
      (educationList) => twinDocument(buildEducationTwin(educationList)),
      twinIdentity(staticPageAddress(EDUCATION_PATH)),
      UNAVAILABLE_TWIN_BODY
    );
    // Contact has no data read, so it needs neither a memoized Effect nor unavailable recovery
    const contact = yield* lifecycle.serveFixed(twinDocument(buildContactTwin()), twinIdentity(staticPageAddress(CONTACT_PATH)));

    const experienceResponse = yield* lifecycle.serveKeyed(
      (slug: string) => Effect.map(catalog.read, ({ experienceBySlug }) => experienceBySlug(slug)),
      (entry) => ({
        text: twinDocument(buildExperienceTwin(entry.experience, entry.address)),
        identity: twinIdentity(entry.address),
      }),
      (slug) => ({ body: UNAVAILABLE_TWIN_BODY, identity: twinIdentity(experiencePageAddress(slug)) }),
      (slug) => ({ body: NOT_FOUND_TWIN_BODY, contentLocation: experiencePageAddress(slug).twinUrl })
    );

    const experience = (request: Request): Effect.Effect<Response> =>
      Option.match(slugFromTwinUrl(request.url), {
        onNone: () => Effect.succeed(respondNotFound(request)),
        // The accepted catalog record and request share the same authored slug and identity address
        onSome: (slug) => experienceResponse(slug, request),
      });

    return { home, education, contact, experience } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
