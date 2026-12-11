// tanstack
import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

// services, features, and other libraries
import { gtMiddleware } from "gt-tanstack-start";
import { RuntimeServer } from "@/lib/runtime-server";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";

const csrfMiddleware = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

const htmlUnavailableFallbackMiddleware = createMiddleware().server(async ({ handlerType, request, next }) => {
  const result = await next();

  if (handlerType !== "router") return result;

  const original = result instanceof Response ? result : result.response;
  if (!original.headers.get("content-type")?.includes("text/html")) return result;

  const response = await RuntimeServer.runPromise(HtmlUnavailableFallback.use((unavailable) => unavailable.apply(request, original)));

  if (result instanceof Response) return response;
  return response === original ? result : { ...result, response };
});

export const startInstance = createStart(() => ({ requestMiddleware: [gtMiddleware, csrfMiddleware, htmlUnavailableFallbackMiddleware] }));
