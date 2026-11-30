// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { routeHandler } from "@/services/rpc";
import { handler } from "@/features/data/rpc/handlers.server";

export const Route = createFileRoute("/api/rpc/data")({ server: { handlers: { POST: routeHandler(handler) } } });
