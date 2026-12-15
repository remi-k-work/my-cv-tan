// services, features, and other libraries
import { Predicate } from "effect";

// types
type MachineDocumentHandler = (event: { readonly request: Request }) => Promise<Response>;

interface ServerRoute {
  readonly options: {
    readonly server?: {
      readonly handlers?: unknown;
    };
  };
}

// Returns the GET and HEAD handlers the public route actually registered
export const machineDocumentRouteHandlers = (route: ServerRoute) => {
  const handlers = route.options.server?.handlers;
  if (!Predicate.isObject(handlers)) throw new Error("route must bind server handlers");

  const handler = (method: "GET" | "HEAD"): MachineDocumentHandler => {
    const candidate: unknown = handlers[method];
    if (!Predicate.isFunction(candidate)) throw new Error(`route ${method} handler must be a function`);
    return candidate as MachineDocumentHandler;
  };

  return { GET: handler("GET"), HEAD: handler("HEAD") } as const;
};
