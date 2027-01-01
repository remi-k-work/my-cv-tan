// services, features, and other libraries
import { Layer } from "effect";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";
import { TwinDocuments } from "@/features/twins/services/twin-documents";
import { MachineDocumentLifecycle } from "./machine-document-lifecycle";

// Production and tests share the family services, Discovery catalog and document lifecycle; only the Data source differs
export const MachineDocumentsLayer = Layer.mergeAll(TwinDocuments.layer, DiscoveryDocuments.layer).pipe(
  Layer.provideMerge(DiscoveryCatalog.layer),
  Layer.provide(MachineDocumentLifecycle.layer)
);
