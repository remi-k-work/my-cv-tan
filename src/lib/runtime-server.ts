// services, features, and other libraries
import { Layer, Logger, ManagedRuntime } from "effect";
import { Data } from "@/features/data/services/data";
import { UnavailableFallback } from "@/features/unavailable-fallback/services/unavailable-fallback";
import { MachineDocumentsLayer } from "@/lib/http/machine-document-layer";
import { DocumentHead } from "@/features/document-head/services/document-head";

const LoggerLayer = Logger.layer([Logger.consolePretty()]);

// Decode localized assets once and share response preparation across both Machine-document families
const DocumentsLayer = MachineDocumentsLayer.pipe(Layer.provideMerge(Data.layer), Layer.provideMerge(UnavailableFallback.layer));
const MainLayer = Layer.mergeAll(LoggerLayer, DocumentsLayer, DocumentHead.layer);

export const RuntimeServer = ManagedRuntime.make(MainLayer);
