// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineHandlers } from "@/lib/server-route.server";
import { Markdown } from "@/features/markdown/services/markdown";

export const Route = createFileRoute("/{$slug}.md")({
  server: {
    handlers: machineHandlers((request) => Markdown.use((markdown) => markdown.experience(request))),
  },
});
