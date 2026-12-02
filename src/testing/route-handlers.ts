// services, features, and other libraries
import { Predicate } from "effect";

export type DocumentHandler = (event: { readonly request: Request }) => Promise<Response>;

interface ServerRoute {
  readonly options: {
    readonly server?: {
      readonly handlers?: unknown;
    };
  };
}

const methodHandler = (handlers: unknown, method: "GET" | "HEAD"): DocumentHandler => {
  if (!Predicate.isObject(handlers) || !(method in handlers)) {
    throw new Error(`route must bind a ${method} handler`);
  }

  const handler: unknown = handlers[method as keyof typeof handlers];
  if (!Predicate.isFunction(handler)) throw new Error(`route ${method} handler must be a function`);

  return handler as DocumentHandler;
};

// Returns the pair the route registered, so a test can prove both verbs reach the same function
export const routeHandlers = (route: ServerRoute) => {
  const handlers = route.options.server?.handlers;
  return { get: methodHandler(handlers, "GET"), head: methodHandler(handlers, "HEAD") } as const;
};

export const routeHandler = (route: ServerRoute): DocumentHandler => routeHandlers(route).get;
