// services, features, and other libraries
import { Layer, Logger, ManagedRuntime } from "effect";
import { HtmlUnavailableFallback } from "@/features/data/services/html-unavailable-fallback";
import { TwinDocuments } from "@/features/markdown/services/twin-documents";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";
import { DocumentHead } from "@/features/document-head/services/document-head";

// types
export type ServerServices = Layer.Success<typeof MainLayer>;

const LoggerLayer = Logger.layer([Logger.consolePretty()]);
const MainLayer = Layer.mergeAll(LoggerLayer, HtmlUnavailableFallback.layer, TwinDocuments.layer, DiscoveryDocuments.layer, DocumentHead.layer);

export const RuntimeServer = ManagedRuntime.make(MainLayer);
