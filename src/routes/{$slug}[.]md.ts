// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineDocumentHandlers } from "@/lib/http/machine-document-route.server";
import { TwinDocuments } from "@/features/twins/services/twin-documents";

export const Route = createFileRoute("/{$slug}.md")({
  server: {
    handlers: machineDocumentHandlers((request) => TwinDocuments.use((twins) => twins.experience(request))),
  },
});
