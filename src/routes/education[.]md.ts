// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineDocumentHandlers } from "@/lib/machine-document-route.server";
import { TwinDocuments } from "@/features/markdown/services/twin-documents";

// constants
import { EDUCATION_PATH } from "@/domain/constants";

export const Route = createFileRoute("/education.md")({
  server: {
    handlers: machineDocumentHandlers(() => TwinDocuments.use((twins) => twins.staticPages[EDUCATION_PATH])),
  },
});
