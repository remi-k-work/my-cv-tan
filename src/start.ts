// tanstack
import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

// services, features, and other libraries
import { gtMiddleware } from "gt-tanstack-start";
import { RuntimeServer } from "@/lib/runtime-server";
import { HtmlOutage } from "@/features/data/services/html-outage";

const csrfMiddleware = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

const htmlDataResponseMiddleware = createMiddleware().server(async ({ handlerType, request, next }) => {
  const result = await next();

  if (handlerType !== "router") return result;
  if (result instanceof Response) return RuntimeServer.runPromise(HtmlOutage.use((outage) => outage.apply(request, result)));

  const response = await RuntimeServer.runPromise(HtmlOutage.use((outage) => outage.apply(request, result.response)));
  return response === result.response ? result : { ...result, response };
});

export const startInstance = createStart(() => ({ requestMiddleware: [gtMiddleware, csrfMiddleware, htmlDataResponseMiddleware] }));
