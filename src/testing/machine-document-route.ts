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

// Returns the GET handler the public route actually registered
export const machineDocumentRouteHandler = (route: ServerRoute): MachineDocumentHandler => {
  const handlers = route.options.server?.handlers;
  if (!Predicate.isObject(handlers) || !("GET" in handlers)) throw new Error("route must bind a GET handler");

  const handler: unknown = handlers.GET;
  if (!Predicate.isFunction(handler)) throw new Error("route GET handler must be a function");

  return handler as MachineDocumentHandler;
};
