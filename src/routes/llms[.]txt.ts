// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineRoute } from "@/lib/server-route";
import { DiscoveryDocuments } from "@/features/discovery/services/documents";

// AI system site index endpoint (GEO)
export const Route = createFileRoute("/llms.txt")(machineRoute(() => DiscoveryDocuments.use((documents) => documents.llms)));