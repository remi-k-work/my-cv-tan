// tanstack
import { createMiddleware } from "@tanstack/react-start";

// services, features, and other libraries
import { RuntimeServer } from "@/lib/runtime-server";
import { UnavailableFallback } from "./services/unavailable-fallback";

// Thin Start adapter: router responses pass through the module's HTML response seam
export const unavailableFallbackMiddleware = createMiddleware().server(async ({ handlerType, request, next }) => {
  const result = await next();

  if (handlerType !== "router") return result;

  return RuntimeServer.runPromise(UnavailableFallback.use((fallback) => fallback.finalizeRouterResult(request, result)));
});
