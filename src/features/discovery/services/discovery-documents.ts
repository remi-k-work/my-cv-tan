// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

// constants
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";

export class DiscoveryDocuments extends Context.Service<DiscoveryDocuments>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments", {
  make: Effect.gen(function* () {
    const { sourceExperienceList } = yield* Data;

    const discoveryDocument = ({
      kind,
      contentLocation,
      build,
      unavailableBody,
    }: {
      readonly kind: "aiIndex" | "sitemap";
      readonly contentLocation: string;
      readonly build: (experiences: ExperienceList) => string;
      readonly unavailableBody: string;
    }) =>
      sourceExperienceList.pipe(
        Effect.map((experiences) => machineDocumentResponse({ kind, outcome: "ok", body: build(experiences), contentLocation })),
        recoverUnavailableDocument(`[${contentLocation}]`, () =>
          machineDocumentResponse({ kind, outcome: "unavailable", body: unavailableBody, contentLocation })
        ),
        Effect.withSpan(`DiscoveryDocuments.${kind}`)
      );

    const robots = Effect.sync(() => machineDocumentResponse({ kind: "robots", outcome: "ok", body: ROBOTS_TXT, contentLocation: ROBOTS_URL })).pipe(
      Effect.withSpan("DiscoveryDocuments.robots")
    );

    const sitemap = discoveryDocument({
      kind: "sitemap",
      contentLocation: SITEMAP_URL,
      build: buildSitemapXml,
      unavailableBody: SITEMAP_UNAVAILABLE_XML,
    });

    const aiIndex = discoveryDocument({
      kind: "aiIndex",
      contentLocation: AI_INDEX.url,
      build: buildAiIndex,
      unavailableBody: AI_INDEX_UNAVAILABLE_BODY,
    });

    return { robots, sitemap, aiIndex } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(Data.layer));
}
