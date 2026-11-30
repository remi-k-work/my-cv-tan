// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { documentRoute } from "@/lib/server-route";
import { DiscoveryDocuments } from "@/features/discovery/services/documents";

const handler = documentRoute(() => DiscoveryDocuments.use((documents) => documents.llms));

// AI system site index endpoint (GEO)
export const Route = createFileRoute("/llms.txt")({ server: { handlers: { GET: handler, HEAD: handler } } });
