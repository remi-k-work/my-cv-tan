// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { documentRoute } from "@/lib/server-route";
import { DiscoveryDocuments } from "@/features/discovery/services/documents";

const handler = documentRoute(() => DiscoveryDocuments.use((documents) => documents.sitemap));

export const Route = createFileRoute("/sitemap.xml")({ server: { handlers: { GET: handler, HEAD: handler } } });
