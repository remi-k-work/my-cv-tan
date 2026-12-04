// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineHandlers } from "@/lib/server-route.server";
import { TwinDocuments } from "@/features/markdown/services/twin-documents";

// constants
import { HOME_PATH } from "@/domain/constants";

export const Route = createFileRoute("/index.md")({
  server: {
    handlers: machineHandlers(() => TwinDocuments.use((twins) => twins.staticPages[HOME_PATH])),
  },
});
