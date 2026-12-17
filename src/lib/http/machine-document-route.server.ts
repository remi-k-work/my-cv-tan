// tanstack
import { removeResponseHeader } from "@tanstack/react-start/server";

// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeServer } from "../runtime-server";

// types
import type { ManagedRuntime } from "effect";

type RuntimeServices = ManagedRuntime.ManagedRuntime.Services<typeof RuntimeServer>;

// Server routes can inherit Set-Cookie from request middleware even when their content is public
// and independent of the visitor; direct handler tests have no Start response context
const removeSetCookieHeader = Effect.try(() => removeResponseHeader("set-cookie")).pipe(
  // A direct handler call has no Start response context to update
  Effect.ignore
);

// One Machine document binds both verbs; the response envelope owns conditional and HEAD semantics
// The finalizer also strips middleware cookie state on failure or interruption
export const machineDocumentHandlers = (document: (request: Request) => Effect.Effect<Response, never, RuntimeServices>) => {
  const handler = ({ request }: { readonly request: Request }): Promise<Response> =>
    RuntimeServer.runPromise(document(request).pipe(Effect.ensuring(removeSetCookieHeader)), { signal: request.signal });

  return { GET: handler, HEAD: handler };
};
