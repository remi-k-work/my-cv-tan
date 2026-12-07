// tanstack
import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

// services, features, and other libraries
import { gtMiddleware } from "gt-tanstack-start";
import { RuntimeServer } from "@/lib/runtime-server";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";

const csrfMiddleware = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

export const htmlDataResponseMiddleware = createMiddleware().server(async ({ handlerType, request, next }) => {
  const result = await next();

  if (handlerType !== "router") return result;
  if (result instanceof Response) return RuntimeServer.runPromise(HtmlUnavailableFallback.use((unavailable) => unavailable.apply(request, result)));

  const response = await RuntimeServer.runPromise(HtmlUnavailableFallback.use((unavailable) => unavailable.apply(request, result.response)));
  return response === result.response ? result : { ...result, response };
});

export const startInstance = createStart(() => ({ requestMiddleware: [gtMiddleware, csrfMiddleware, htmlDataResponseMiddleware] }));
