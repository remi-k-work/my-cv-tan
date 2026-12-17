// services, features, and other libraries
import { Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { MachineDocumentsLayer } from "@/lib/http/machine-document-layer";

// Replace only the data source; the production family, catalog and cache composition remains intact
export const machineDocumentsLayer = (data: Data["Service"]) => MachineDocumentsLayer.pipe(Layer.provide(Layer.succeed(Data, data)));
