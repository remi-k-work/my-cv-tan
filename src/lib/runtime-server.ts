// services, features, and other libraries
import { Layer, Logger, ManagedRuntime } from "effect";
import { Data } from "@/features/data/services/data";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";
import { MachineDocumentsLayer } from "@/lib/http/machine-document-layer";
import { DocumentHead } from "@/features/document-head/services/document-head";
import { ExperiencePublication } from "@/features/experience/services/publication";

const LoggerLayer = Logger.layer([Logger.consolePretty()]);

// Decode localized assets once and share response preparation across both Machine-document families
const DocumentsLayer = MachineDocumentsLayer.pipe(Layer.provideMerge(Data.layer));
const MainLayer = Layer.mergeAll(LoggerLayer, DocumentsLayer, HtmlUnavailableFallback.layer, DocumentHead.layer, ExperiencePublication.layer);

export const RuntimeServer = ManagedRuntime.make(MainLayer);
