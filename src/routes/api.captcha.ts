// tanstack
import { createFileRoute } from "@tanstack/react-router";

// services, features, and other libraries
import { routeHandler } from "@/services/rpc";
import { handler } from "@/features/captcha/http/handlers.server";

export const Route = createFileRoute("/api/captcha")({ server: { handlers: { GET: routeHandler(handler) } } });
