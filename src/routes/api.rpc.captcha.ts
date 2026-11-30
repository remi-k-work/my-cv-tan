// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { routeHandler } from "@/services/rpc";
import { handler } from "@/features/captcha/rpc/handlers.server";

export const Route = createFileRoute("/api/rpc/captcha")({ server: { handlers: { POST: routeHandler(handler) } } });
