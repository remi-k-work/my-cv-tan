// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineDocumentHandlers } from "@/lib/http/machine-document-route.server";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: machineDocumentHandlers((request) => DiscoveryDocuments.use((documents) => documents.sitemap(request))),
  },
});
