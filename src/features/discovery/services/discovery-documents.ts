// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { SourceData } from "@/features/data/services/source-data";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";

// types
import type { RequiredDataError } from "@/domain/errors";

// constants
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";

const DOCUMENTS = {
  sitemap: { contentLocation: SITEMAP_URL, unavailableBody: SITEMAP_UNAVAILABLE_XML },
  aiIndex: { contentLocation: AI_INDEX.url, unavailableBody: AI_INDEX_UNAVAILABLE_BODY },
} as const;

export class DiscoveryDocuments extends Context.Service<DiscoveryDocuments>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments", {
  make: Effect.gen(function* () {
    const source = yield* SourceData;
    const cache = yield* MachineDocumentCache;

    const document = (kind: keyof typeof DOCUMENTS, body: Effect.Effect<string, RequiredDataError>) => {
      const { contentLocation, unavailableBody } = DOCUMENTS[kind];

      return Effect.map(
        cache.cacheText(body),
        (text) => (request: Request) =>
          text.pipe(
            Effect.map((document) => machineDocumentResponse({ ...document, kind, outcome: "ok", contentLocation }, request)),
            recoverUnavailableDocument({ kind, outcome: "unavailable", body: unavailableBody, contentLocation }, request),
            Effect.withSpan(`DiscoveryDocuments.${kind}`)
          )
      );
    };

    const sitemap = yield* document("sitemap", source.experienceList.pipe(Effect.map(buildSitemapXml)));
    const aiIndex = yield* document("aiIndex", source.experienceList.pipe(Effect.map(buildAiIndex)));

    const robotsBody = yield* cache.cacheText(Effect.succeed(ROBOTS_TXT));
    const robots = (request: Request) =>
      robotsBody.pipe(
        Effect.map((document) => machineDocumentResponse({ ...document, kind: "robots", outcome: "ok", contentLocation: ROBOTS_URL }, request)),
        Effect.withSpan("DiscoveryDocuments.robots")
      );

    return { robots, sitemap, aiIndex } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
