// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineRoute } from "@/lib/server-route";
import { DiscoveryDocuments } from "@/features/discovery/services/documents";

export const Route = createFileRoute("/sitemap.xml")(machineRoute(() => DiscoveryDocuments.use((documents) => documents.sitemap)));