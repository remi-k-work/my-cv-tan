// services, features, and other libraries
import { Layer } from "effect";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";
import { TwinDocuments } from "@/features/twins/services/twin-documents";
import { MachineDocumentCache } from "./machine-document-cache";

// Production and tests share the family services, Discovery catalog and response caches; only the Data source differs
export const MachineDocumentsLayer = Layer.mergeAll(TwinDocuments.layer, DiscoveryDocuments.layer).pipe(
  Layer.provideMerge(DiscoveryCatalog.layer),
  Layer.provide(MachineDocumentCache.layer)
);
