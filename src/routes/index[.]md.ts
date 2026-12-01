// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineHandlers } from "@/lib/server-route.server";
import { Markdown } from "@/features/markdown/services/markdown";

// constants
import { HOME_PATH } from "@/domain/constants";

export const Route = createFileRoute("/index.md")({
  server: {
    handlers: machineHandlers((request) => Markdown.use((markdown) => markdown.pages[HOME_PATH](request))),
  },
});
