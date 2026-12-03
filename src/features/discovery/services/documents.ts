// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { recoverDataFailure } from "@/features/data/domain/required";
import { buildSitemapXml, SITEMAP_UNAVAILABLE_XML } from "@/features/discovery/domain/sitemap";
import { buildLlmsTxt, unavailableIndexBody } from "@/features/discovery/domain/llms";
import { machineDocument } from "@/lib/http";
import { absoluteUrl } from "@/domain/urls";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

// constants
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { LLMS_TXT_INDEX, SITEMAP_INDEX } from "@/domain/links";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";

const ROBOTS_URL = absoluteUrl("/robots.txt");

// The three public discovery documents share one service because they share one question: what should a crawler read about this site?
export class DiscoveryDocuments extends Context.Service<DiscoveryDocuments>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments", {
  make: Effect.map(Data, ({ requiredExperienceList }) => {
    // One lifecycle for the dataset-built discovery documents: read, build, recover with the
    // document's own envelope, attach a span; robots.txt reads nothing and is built directly
    const discoveryDocument = (document: {
      readonly span: string;
      readonly logPrefix: string;
      readonly kind: "txt" | "xml";
      readonly contentLocation: string;
      readonly build: (experiences: ExperienceList) => string;
      readonly unavailableBody: string;
    }) =>
      requiredExperienceList(DEFAULT_LANGUAGE).pipe(
        Effect.map((experiences) =>
          machineDocument({ kind: document.kind, outcome: "ok", body: document.build(experiences), contentLocation: document.contentLocation })
        ),
        recoverDataFailure(
          () => document.logPrefix,
          () => machineDocument({ kind: document.kind, outcome: "unavailable", body: document.unavailableBody, contentLocation: document.contentLocation })
        ),
        Effect.withSpan(`DiscoveryDocuments.${document.span}`)
      );

    const robots = Effect.sync(() => machineDocument({ kind: "txt", outcome: "ok", body: ROBOTS_TXT, contentLocation: ROBOTS_URL })).pipe(
      Effect.withSpan("DiscoveryDocuments.robots")
    );

    const sitemap = discoveryDocument({
      span: "sitemap",
      logPrefix: "[SITEMAP.XML]",
      kind: "xml",
      contentLocation: SITEMAP_INDEX.url,
      build: buildSitemapXml,
      unavailableBody: SITEMAP_UNAVAILABLE_XML,
    });

    const llms = discoveryDocument({
      span: "llms",
      logPrefix: "[LLMS.TXT]",
      kind: "txt",
      contentLocation: LLMS_TXT_INDEX.url,
      build: buildLlmsTxt,
      unavailableBody: unavailableIndexBody(LLMS_TXT_INDEX.name),
    });

    return { robots, sitemap, llms } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Data.layer));
}
