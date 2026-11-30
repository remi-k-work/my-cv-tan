// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Datasets } from "@/features/data/services/datasets";
import { recoverDataFailure } from "@/features/data/domain/required";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildLlmsTxt, unavailableIndexBody } from "@/features/discovery/domain/llms";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { sitemapResponse, sitemapUnavailableResponse, txtResponse, txtUnavailableResponse } from "@/lib/http-response";
import { absoluteUrl } from "@/domain/urls";

// constants
import { DEFAULT_LANGUAGE } from "@/domain/constants";
import { LLMS_TXT_INDEX } from "@/domain/discovery";

const ROBOTS_URL = absoluteUrl("/robots.txt");

// The three public discovery documents share one service because they share one question: what
// should a crawler read about this site? Robots is constant; sitemap and llms are the same
// Datasets read projected two ways, so they recover failures with the envelope their document owns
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
      const sitemap = experienceList(DEFAULT_LANGUAGE).pipe(
        Effect.map((experiences) => sitemapResponse(buildSitemapXml(experiences))),
        recoverDataFailure(() => "[SITEMAP.XML]", sitemapUnavailableResponse),
        Effect.withSpan("DiscoveryDocuments.sitemap")
      );

      // Re-run the dataset read for every request and recover outages without caching the failure
      const llms = experienceList(DEFAULT_LANGUAGE).pipe(
        Effect.map((experiences) => txtResponse(buildLlmsTxt(experiences), LLMS_TXT_INDEX.url)),
        recoverDataFailure(
          () => "[LLMS.TXT]",
          () => txtUnavailableResponse(unavailableIndexBody(LLMS_TXT_INDEX.name), LLMS_TXT_INDEX.url)
        ),
        Effect.withSpan("DiscoveryDocuments.llms")
      );

      return DiscoveryDocuments.of({ robots, sitemap, llms });
    })
  );
}
