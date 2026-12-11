// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Digest } from "effect/crypto";
import { Data } from "@/features/data/services/data";
import { requireData } from "@/features/data/domain/required";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { cacheMachineDocumentBody, cacheMachineDocumentText, machineDocumentResponse, recoverUnavailableDocument } from "@/lib/http/machine-documents";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentText } from "@/lib/http/machine-documents";

// constants
import { AI_INDEX, ROBOTS_URL, SITEMAP_URL } from "@/domain/links";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { AI_INDEX_UNAVAILABLE_BODY } from "@/features/discovery/domain/ai-index";
import { SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";

const DOCUMENTS = {
  sitemap: { contentLocation: SITEMAP_URL, unavailableBody: SITEMAP_UNAVAILABLE_XML },
  aiIndex: { contentLocation: AI_INDEX.url, unavailableBody: AI_INDEX_UNAVAILABLE_BODY },
} as const;

export class DiscoveryDocuments extends Context.Service<DiscoveryDocuments>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments", {
  make: Effect.gen(function* () {
    const data = yield* Data;
    const digest = yield* Digest.Digest;

    // Discovery documents are English-only; derive the required source read once so Data keeps one read family
    const experiences = yield* cacheMachineDocumentBody(requireData(data.experienceList(SOURCE_LANGUAGE), "experience list"));

    const document = (kind: keyof typeof DOCUMENTS, body: Effect.Effect<MachineDocumentText, RequiredDataError>) => {
      const { contentLocation, unavailableBody } = DOCUMENTS[kind];

      return body.pipe(
        Effect.map(({ body, etag }) => machineDocumentResponse({ kind, outcome: "ok", body, contentLocation }, etag)),
        recoverUnavailableDocument({ kind, outcome: "unavailable", body: unavailableBody, contentLocation }),
        Effect.withSpan(`DiscoveryDocuments.${kind}`)
      );
    };

    const sitemapBody = yield* cacheMachineDocumentText(digest, experiences.pipe(Effect.map(buildSitemapXml)));
    const aiIndexBody = yield* cacheMachineDocumentText(digest, experiences.pipe(Effect.map(buildAiIndex)));

    const sitemap = document("sitemap", sitemapBody);
    const aiIndex = document("aiIndex", aiIndexBody);

    const robotsBody = yield* cacheMachineDocumentText(digest, Effect.succeed(ROBOTS_TXT));
    const robots = robotsBody.pipe(
      Effect.map(({ body, etag }) => machineDocumentResponse({ kind: "robots", outcome: "ok", body, contentLocation: ROBOTS_URL }, etag)),
      Effect.withSpan("DiscoveryDocuments.robots")
    );

    return { robots, sitemap, aiIndex } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
