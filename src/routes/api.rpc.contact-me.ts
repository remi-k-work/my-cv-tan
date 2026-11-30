// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { routeHandler } from "@/services/rpc";
import { handler } from "@/features/contact-me/rpc/handlers.server";

export const Route = createFileRoute("/api/rpc/contact-me")({ server: { handlers: { POST: routeHandler(handler) } } });
