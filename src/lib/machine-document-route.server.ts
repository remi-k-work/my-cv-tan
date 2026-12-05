// tanstack
import { removeResponseHeader } from "@tanstack/react-start/server";

// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeServer } from "./runtime-server";

// types
import type { ServerServices } from "./runtime-server";

// Server routes can inherit Set-Cookie from request middleware even when their content is public
// and independent of the visitor; direct handler tests have no Start response context
const removeSetCookieHeader = () => {
  try {
    removeResponseHeader("set-cookie");
  } catch {
    // A direct handler call has no Start response context to update
  }
};

// HEAD returns the GET representation's metadata without transferring its body
const headResponse = (request: Request, response: Response) =>
  request.method === "HEAD" ? new Response(null, { status: response.status, statusText: response.statusText, headers: response.headers }) : response;

// One Machine document binds both verbs; the finalizer also strips middleware cookie state on failure or interruption
export const machineDocumentHandlers = <R extends ServerServices>(document: (request: Request) => Effect.Effect<Response, never, R>) => {
  const handler = ({ request }: { readonly request: Request }): Promise<Response> =>
    RuntimeServer.runPromise(
      document(request).pipe(
        Effect.map((response) => headResponse(request, response)),
        Effect.ensuring(Effect.sync(removeSetCookieHeader))
      ),
      { signal: request.signal }
    );

  return { GET: handler, HEAD: handler };
};
