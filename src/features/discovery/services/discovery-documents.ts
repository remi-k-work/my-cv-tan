// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { absoluteUrl } from "@/domain/urls";
import { recoverUnavailableDocument } from "@/features/data/services/unavailable-document";
import { Data } from "@/features/data/services/data";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { machineDocumentResponse } from "@/lib/http";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

// constants
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";

export class DiscoveryDocuments extends Context.Service<DiscoveryDocuments>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments", {
  make: Effect.gen(function* () {
    const { sourceExperienceList } = yield* Data;

    const discoveryDocument = (document: {
      readonly name: "sitemap.xml" | "llms.txt";
      readonly kind: "txt" | "xml";
      readonly contentLocation: string;
      readonly build: (experiences: ExperienceList) => string;
      readonly unavailableBody: string;
    }) =>
      sourceExperienceList.pipe(
        Effect.map((experiences) =>
          machineDocumentResponse({ kind: document.kind, outcome: "ok", body: document.build(experiences), contentLocation: document.contentLocation })
        ),
        recoverUnavailableDocument(`[${document.name.toUpperCase()}]`, () =>
          machineDocumentResponse({ kind: document.kind, outcome: "unavailable", body: document.unavailableBody, contentLocation: document.contentLocation })
        ),
        Effect.withSpan(`DiscoveryDocuments.${document.name}`)
      );

    const robots = Effect.sync(() =>
      machineDocumentResponse({ kind: "txt", outcome: "ok", body: ROBOTS_TXT, contentLocation: absoluteUrl("/robots.txt") })
    ).pipe(Effect.withSpan("DiscoveryDocuments.robots.txt"));

    const sitemap = discoveryDocument({
      name: "sitemap.xml",
      kind: "xml",
      contentLocation: SITEMAP_URL,
      build: buildSitemapXml,
      unavailableBody: SITEMAP_UNAVAILABLE_XML,
    });

    const aiIndex = discoveryDocument({
      name: "llms.txt",
      kind: "txt",
      contentLocation: AI_INDEX.url,
      build: buildAiIndex,
      unavailableBody: AI_INDEX_UNAVAILABLE_BODY,
    });

    return { robots, sitemap, aiIndex } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Data.layer));
}
