// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { documentRoute } from "@/lib/server-route";
import { Markdown } from "@/features/markdown/services/markdown";

const handler = documentRoute((request) => Markdown.use((markdown) => markdown.experience(request)));

export const Route = createFileRoute("/{$slug}.md")({ server: { handlers: { GET: handler, HEAD: handler } } });
