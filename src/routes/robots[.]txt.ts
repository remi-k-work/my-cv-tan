// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineDocumentHandlers } from "@/lib/http/machine-document-route.server";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: machineDocumentHandlers((request) => DiscoveryDocuments.use((documents) => documents.robots(request))),
  },
});
