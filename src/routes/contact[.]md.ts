// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { documentRoute } from "@/lib/server-route";
import { Markdown } from "@/features/markdown/services/markdown";

// constants
import { CONTACT_PATH } from "@/domain/constants";

const handler = documentRoute((request) => Markdown.use((markdown) => markdown.pages[CONTACT_PATH](request)));

export const Route = createFileRoute("/contact.md")({ server: { handlers: { GET: handler, HEAD: handler } } });
