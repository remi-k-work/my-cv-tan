// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineHandlers } from "@/lib/server-route.server";
import { Markdown } from "@/features/markdown/services/markdown";

// constants
import { EDUCATION_PATH } from "@/domain/constants";

export const Route = createFileRoute("/education.md")({
  server: {
    handlers: machineHandlers((request) => Markdown.use((markdown) => markdown.pages[EDUCATION_PATH](request))),
  },
});
