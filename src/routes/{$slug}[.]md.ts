// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineRoute } from "@/lib/server-route";
import { Markdown } from "@/features/markdown/services/markdown";

export const Route = createFileRoute("/{$slug}.md")(machineRoute((request) => Markdown.use((markdown) => markdown.experience(request))));