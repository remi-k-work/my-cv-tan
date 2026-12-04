// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineHandlers } from "@/lib/server-route.server";
import { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: machineHandlers(() => DiscoveryDocuments.use((documents) => documents.sitemap)),
  },
});
