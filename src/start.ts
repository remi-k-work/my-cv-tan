// tanstack
import { createStart, createCsrfMiddleware } from "@tanstack/react-start";

// services, features, and other libraries
import { unavailableFallbackMiddleware } from "@/features/unavailable-fallback/request-middleware";

const csrfMiddleware = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });

export const startInstance = createStart(() => ({ requestMiddleware: [csrfMiddleware, unavailableFallbackMiddleware] }));
