import { Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";
import { TwinDocuments } from "@/features/twins/services/twin-documents";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";

// Exercise both Machine document families against the same catalog and response caches as production
export const machineDocumentsLayer = (data: Data["Service"]) =>
  Layer.mergeAll(TwinDocuments.layer, DiscoveryDocuments.layer).pipe(
    Layer.provideMerge(DiscoveryCatalog.layer),
    Layer.provide(MachineDocumentCache.layer),
    Layer.provide(Layer.succeed(Data, data))
  );
