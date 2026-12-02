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

const catalogueDocument = (
  requiredExperienceList: Data["Service"]["requiredExperienceList"],
  document: {
    readonly span: string;
    readonly logPrefix: string;
    readonly build: (experiences: ExperienceList) => string;
    readonly respond: (body: string) => Response;
    readonly unavailable: () => Response;
  }
) =>
  requiredExperienceList(DEFAULT_LANGUAGE).pipe(
    Effect.map((experiences) => document.respond(document.build(experiences))),
    recoverDataFailure(() => document.logPrefix, document.unavailable),
    Effect.withSpan(`DiscoveryDocuments.${document.span}`)
  );

// The three public discovery documents share one service because they share one question: what should a crawler read about this site?
export class DiscoveryDocuments extends Context.Service<DiscoveryDocuments>()("my-cv-v4-tan/features/discovery/services/DiscoveryDocuments", {
  make: Effect.map(Data, ({ requiredExperienceList }) => {
    const robots = Effect.sync(() => machineDocument({ kind: "txt", outcome: "ok", body: ROBOTS_TXT, contentLocation: ROBOTS_URL })).pipe(
      Effect.withSpan("DiscoveryDocuments.robots")
    );

    const sitemap = catalogueDocument(requiredExperienceList, {
      span: "sitemap",
      logPrefix: "[SITEMAP.XML]",
      build: buildSitemapXml,
      respond: (body) => machineDocument({ kind: "xml", outcome: "ok", body, contentLocation: SITEMAP_INDEX.url }),
      unavailable: () => machineDocument({ kind: "xml", outcome: "unavailable", body: SITEMAP_UNAVAILABLE_XML, contentLocation: SITEMAP_INDEX.url }),
    });

    const llms = catalogueDocument(requiredExperienceList, {
      span: "llms",
      logPrefix: "[LLMS.TXT]",
      build: buildLlmsTxt,
      respond: (body) => machineDocument({ kind: "txt", outcome: "ok", body, contentLocation: LLMS_TXT_INDEX.url }),
      unavailable: () =>
        machineDocument({ kind: "txt", outcome: "unavailable", body: unavailableIndexBody(LLMS_TXT_INDEX.name), contentLocation: LLMS_TXT_INDEX.url }),
    });

    return { robots, sitemap, llms } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Data.layer));
}
