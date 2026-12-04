// tanstack
import { removeResponseHeader } from "@tanstack/react-start/server";

// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeServer } from "./runtime-server";

// types
import type { ServerServices } from "./runtime-server";

// A document route: TanStack hands it the request, it answers with a finished response
type DocumentRoute = (event: { readonly request: Request }) => Promise<Response>;

// Every Machine document is built from its request, even when the builder ignores it
type MachineDocumentEffect<R extends ServerServices = never> = (request: Request) => Effect.Effect<Response, never, R>;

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

// Machine documents are public and visitor-independent, so stripping is unconditional
const documentRoute =
  <R extends ServerServices>(document: MachineDocumentEffect<R>): DocumentRoute =>
  ({ request }: { request: Request }) =>
    // The finalizer rides the Effect, so it also runs when the document fails or the runtime
    // interrupts it — the same guarantee try/finally gave at the promise boundary
    RuntimeServer.runPromise(
      document(request).pipe(
        Effect.map((response) => headResponse(request, response)),
        Effect.ensuring(Effect.sync(removeSetCookieHeader))
      ),
      { signal: request.signal }
    );

// A machine document binds one document to both verbs in one place
export const machineHandlers = <R extends ServerServices>(document: MachineDocumentEffect<R>) => {
  const handler = documentRoute(document);

  return { GET: handler, HEAD: handler };
};
