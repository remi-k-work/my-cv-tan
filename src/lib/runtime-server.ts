// services, features, and other libraries
import { Layer, Logger, ManagedRuntime } from "effect";
import { Data } from "@/features/data/services/data";
import { SourceData } from "@/features/data/services/source-data";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";
import { TwinDocuments } from "@/features/twins/services/twin-documents";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { DocumentHead } from "@/features/document-head/services/document-head";

const LoggerLayer = Logger.layer([Logger.consolePretty()]);

// Decode localized assets once for loaders and both Machine-document families
const DocumentsLayer = Layer.mergeAll(TwinDocuments.layer, DiscoveryDocuments.layer).pipe(
  Layer.provideMerge(DiscoveryCatalog.layer),
  Layer.provide(SourceData.layer),
  Layer.provideMerge(Data.layer),
  Layer.provideMerge(MachineDocumentCache.layer)
);
const MainLayer = Layer.mergeAll(LoggerLayer, DocumentsLayer, HtmlUnavailableFallback.layer, DocumentHead.layer);

export const RuntimeServer = ManagedRuntime.make(MainLayer);
