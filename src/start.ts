// tanstack
import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

// services, features, and other libraries
import { Option, pipe, String } from "effect";
import { RuntimeServer } from "@/lib/runtime-server";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";

const csrfMiddleware = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

const htmlUnavailableFallbackMiddleware = createMiddleware().server(async ({ handlerType, request, next }) => {
  const result = await next();

  if (handlerType !== "router") return result;

  const original = result instanceof Response ? result : result.response;
  const isHtml = pipe(
    Option.fromNullishOr(original.headers.get("content-type")),
    Option.map(String.includes("text/html")),
    Option.getOrElse(() => false)
  );
  if (!isHtml) return result;

  const response = await RuntimeServer.runPromise(HtmlUnavailableFallback.use((unavailable) => unavailable.apply(request, original)));

  if (result instanceof Response) return response;
  return response === original ? result : { ...result, response };
});

export const startInstance = createStart(() => ({ requestMiddleware: [csrfMiddleware, htmlUnavailableFallbackMiddleware] }));
