// The plumbing every machine-readable document route shares: run its Effect pipeline on the server
// runtime, then strip visitor state from public documents
// Kept out of both features so the server runtime is entered in exactly one place

// tanstack
import { removeResponseHeader } from "@tanstack/react-start/server";

// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeServer } from "./runtime-server";

// types
import type { ServerServices } from "./runtime-server";

// A document route: TanStack hands it the request, it answers with a finished response
type DocumentRoute = (event: { readonly request: Request }) => Promise<Response>;

// One machine-readable document: an Effect, or a function building one from the request. A
// document that reads no request state (robots.txt) passes its Effect directly.
type MachineDocument<R extends ServerServices = never> = Effect.Effect<Response, never, R> | ((request: Request) => Effect.Effect<Response, never, R>);

const documentEffect = <R extends ServerServices>(document: MachineDocument<R>, request: Request): Effect.Effect<Response, never, R> =>
  typeof document === "function" ? document(request) : document;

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

// Machine-readable documents are public and visitor-independent, so stripping is unconditional
export const documentRoute =
  <R extends ServerServices>(document: MachineDocument<R>): DocumentRoute =>
  ({ request }: { request: Request }) =>
    // The finalizer rides the Effect, so it also runs when the document fails or the runtime
    // interrupts it — the same guarantee try/finally gave at the promise boundary
    RuntimeServer.runPromise(
      documentEffect(document, request).pipe(
        Effect.map((response) => headResponse(request, response)),
        Effect.ensuring(Effect.sync(removeSetCookieHeader))
      ),
      { signal: request.signal }
    );

// A machine document binds one document to both verbs in one place. GET and HEAD cannot be given
// different handlers. The route file must still spell `server` literally: TanStack only marks a
// route server-only when the route options are an object literal whose only property is `server`,
// so returning the whole route-options object here would hide that boundary from the route tree.
export const machineHandlers = <R extends ServerServices>(document: MachineDocument<R>) => {
  const handler = documentRoute(document);

  return { GET: handler, HEAD: handler };
};
