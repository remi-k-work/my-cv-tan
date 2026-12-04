// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineHandlers } from "@/lib/server-route.server";
import { TwinDocuments } from "@/features/markdown/services/twin-documents";

// constants
import { EDUCATION_PATH } from "@/domain/constants";

export const Route = createFileRoute("/education.md")({
  server: {
    handlers: machineHandlers(() => TwinDocuments.use((twins) => twins.staticPages[EDUCATION_PATH])),
  },
});
