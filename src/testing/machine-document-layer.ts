// services, features, and other libraries
import { Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { UnavailableFallback } from "@/features/unavailable-fallback/services/unavailable-fallback";
import { MachineDocumentsLayer } from "@/lib/http/machine-document-layer";

// Replace only the data source; the production family, catalog, fallback and lifecycle composition remains intact
export const machineDocumentsLayer = (data: Data["Service"]) =>
  MachineDocumentsLayer.pipe(Layer.provide(Layer.mergeAll(Layer.succeed(Data, data), UnavailableFallback.layer)));
