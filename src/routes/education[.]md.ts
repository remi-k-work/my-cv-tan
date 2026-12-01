// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { machineRoute } from "@/lib/server-route";
import { Markdown } from "@/features/markdown/services/markdown";

// constants
import { EDUCATION_PATH } from "@/domain/constants";

export const Route = createFileRoute("/education.md")(machineRoute((request) => Markdown.use((markdown) => markdown.pages[EDUCATION_PATH](request))));