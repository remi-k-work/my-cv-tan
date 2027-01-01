// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { discoveryDocumentIdentity, MachineDocumentLifecycle } from "@/lib/http/machine-document-lifecycle";

// constants
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { ROBOTS_TXT } from "@/domain/crawl-policy";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";

export class DiscoveryDocuments extends Context.Service<DiscoveryDocuments>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments", {
  make: Effect.gen(function* () {
    const catalog = yield* DiscoveryCatalog;
    const lifecycle = yield* MachineDocumentLifecycle;

    // Each representation is built on demand from the same cached catalog snapshot
    const sitemap = yield* lifecycle.serveCached(catalog.read, buildSitemapXml, discoveryDocumentIdentity("sitemap", SITEMAP_URL), SITEMAP_UNAVAILABLE_XML);
    const aiIndex = yield* lifecycle.serveCached(catalog.read, buildAiIndex, discoveryDocumentIdentity("aiIndex", AI_INDEX.url), AI_INDEX_UNAVAILABLE_BODY);

    // The invariant robots body needs one encoding, hash and response envelope, not a memoized Effect around an already-succeeding value
    const robots = yield* lifecycle.serveFixed(ROBOTS_TXT, discoveryDocumentIdentity("robots", ROBOTS_URL));

    return { robots, sitemap, aiIndex } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
