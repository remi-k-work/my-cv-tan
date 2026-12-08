// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineDocumentHandlers } from "@/lib/http/machine-document-route.server";
import { TwinDocuments } from "@/features/twins/services/twin-documents";

export const Route = createFileRoute("/education.md")({
  server: {
    handlers: machineDocumentHandlers(() => TwinDocuments.use((twins) => twins.education)),
  },
});
