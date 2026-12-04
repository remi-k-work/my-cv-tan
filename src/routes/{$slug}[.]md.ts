// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineHandlers } from "@/lib/server-route.server";
import { TwinDocuments } from "@/features/markdown/services/twin-documents";

export const Route = createFileRoute("/{$slug}.md")({
  server: {
    handlers: machineHandlers((request) => TwinDocuments.use((twins) => twins.experience(request))),
  },
});
