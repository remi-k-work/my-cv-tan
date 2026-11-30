// A TanStack server route binds one handler for both GET and HEAD; the route object is the public
// surface, so a test can exercise the real document wrapper without a feature re-exporting handlers

export type DocumentHandler = (event: { readonly request: Request }) => Promise<Response>;

interface ServerRoute {
  readonly options: {
    readonly server?: {
      readonly handlers?: unknown;
    };
  };
}

const methodHandler = (handlers: unknown, method: "GET" | "HEAD"): DocumentHandler => {
  if (typeof handlers !== "object" || handlers === null || !(method in handlers)) {
    throw new Error(`route must bind a ${method} handler`);
  }

  const handler: unknown = handlers[method as keyof typeof handlers];
  if (typeof handler !== "function") throw new Error(`route ${method} handler must be a function`);

  return handler as DocumentHandler;
};

// Returns the pair the route registered, so a test can prove both verbs reach the same function
export const routeHandlers = (route: ServerRoute) => {
  const handlers = route.options.server?.handlers;
  return { get: methodHandler(handlers, "GET"), head: methodHandler(handlers, "HEAD") } as const;
};

export const routeHandler = (route: ServerRoute): DocumentHandler => routeHandlers(route).get;
