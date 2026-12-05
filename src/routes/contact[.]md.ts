// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineDocumentHandlers } from "@/lib/machine-document-route.server";
import { TwinDocuments } from "@/features/markdown/services/twin-documents";

// constants
import { CONTACT_PATH } from "@/domain/constants";

export const Route = createFileRoute("/contact.md")({
  server: {
    handlers: machineDocumentHandlers(() => TwinDocuments.use((twins) => twins.staticPages[CONTACT_PATH])),
  },
});
