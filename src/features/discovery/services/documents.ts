// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Datasets } from "@/features/data/services/datasets";
import { recoverDataFailure } from "@/features/data/domain/required";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildLlmsTxt, unavailableIndexBody } from "@/features/discovery/domain/llms";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { sitemapResponse, sitemapUnavailableResponse, txtResponse, txtUnavailableResponse } from "@/lib/http";
import { absoluteUrl } from "@/domain/urls";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

// constants
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { LLMS_TXT_INDEX } from "@/domain/public-documents";

const ROBOTS_URL = absoluteUrl("/robots.txt");

// One catalogue read projected into one document. The four steps are the same for every document
// that publishes catalogue data, so only the parts that actually differ are supplied here. Each
// document still reads the dataset itself and recovers with its own envelope, so a failure in one
// never changes what the others publish.
const catalogueDocument = (
  experienceList: Datasets["Service"]["experienceList"],
  document: {
    readonly span: string;
    readonly logPrefix: string;
    readonly build: (experiences: ExperienceList) => string;
    readonly respond: (body: string) => Response;
    readonly unavailable: () => Response;
  }
) =>
  experienceList(DEFAULT_LANGUAGE).pipe(
    Effect.map((experiences) => document.respond(document.build(experiences))),
    recoverDataFailure(() => document.logPrefix, document.unavailable),
    Effect.withSpan(`DiscoveryDocuments.${document.span}`)
  );

// The three public discovery documents share one service because they share one question: what
// should a crawler read about this site? Robots is constant; sitemap and llms project the same
// catalogue two ways
export class DiscoveryDocuments extends Context.Service<
  DiscoveryDocuments,
  {
    readonly robots: Effect.Effect<Response>;
    readonly sitemap: Effect.Effect<Response>;
    readonly llms: Effect.Effect<Response>;
  }
>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments") {
  static readonly layer = Layer.effect(
    DiscoveryDocuments,
    Effect.gen(function* () {
      const { experienceList } = yield* Datasets;

      const robots = Effect.sync(() => txtResponse(ROBOTS_TXT, ROBOTS_URL)).pipe(Effect.withSpan("DiscoveryDocuments.robots"));

      // Localized experience assets guarantee identical unique slugs across languages, so one
      // default-language read suffices for both documents
      const sitemap = catalogueDocument(experienceList, {
        span: "sitemap",
        logPrefix: "[SITEMAP.XML]",
        build: buildSitemapXml,
        respond: sitemapResponse,
        unavailable: sitemapUnavailableResponse,
      });

      const llms = catalogueDocument(experienceList, {
        span: "llms",
        logPrefix: "[LLMS.TXT]",
        build: buildLlmsTxt,
        respond: (body) => txtResponse(body, LLMS_TXT_INDEX.url),
        unavailable: () => txtUnavailableResponse(unavailableIndexBody(LLMS_TXT_INDEX.name), LLMS_TXT_INDEX.url),
      });

      return DiscoveryDocuments.of({ robots, sitemap, llms });
    })
  );
}
