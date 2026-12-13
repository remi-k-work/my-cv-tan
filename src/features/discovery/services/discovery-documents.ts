// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";

// constants
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";

const DOCUMENTS = {
  sitemap: { contentLocation: SITEMAP_URL, unavailableBody: SITEMAP_UNAVAILABLE_XML, build: buildSitemapXml },
  aiIndex: { contentLocation: AI_INDEX.url, unavailableBody: AI_INDEX_UNAVAILABLE_BODY, build: buildAiIndex },
} as const;

export class DiscoveryDocuments extends Context.Service<DiscoveryDocuments>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments", {
  make: Effect.gen(function* () {
    const catalog = yield* DiscoveryCatalog;
    const cache = yield* MachineDocumentCache;
    const dataDocument = (kind: keyof typeof DOCUMENTS) => {
      const { contentLocation, unavailableBody, build } = DOCUMENTS[kind];

      return Effect.map(
        cache.cacheText(catalog.read.pipe(Effect.map(build))),
        (document) => (request: Request) =>
          document.pipe(
            Effect.map((encoded) => machineDocumentResponse({ ...encoded, kind, outcome: "ok", contentLocation }, request)),
            recoverUnavailableDocument({ kind, outcome: "unavailable", body: unavailableBody, contentLocation }, request),
            Effect.withSpan(`DiscoveryDocuments.${kind}`)
          )
      );
    };

    // Each representation is built on demand from the same cached catalog snapshot
    const sitemap = yield* dataDocument("sitemap");
    const aiIndex = yield* dataDocument("aiIndex");

    // The invariant robots body needs one encoding and hash, not a memoized Effect around an already-succeeding value
    const robotsDocument = yield* cache.encodeText(ROBOTS_TXT);
    const robots = (request: Request) =>
      Effect.sync(() => machineDocumentResponse({ ...robotsDocument, kind: "robots", outcome: "ok", contentLocation: ROBOTS_URL }, request)).pipe(
        Effect.withSpan("DiscoveryDocuments.robots")
      );

    return { robots, sitemap, aiIndex } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
