// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineHandlers } from "@/lib/server-route.server";
import { DiscoveryDocuments } from "@/features/discovery/services/documents";

// AI system site index endpoint (GEO)
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: machineHandlers(() => DiscoveryDocuments.use((documents) => documents.llms)),
  },
});
