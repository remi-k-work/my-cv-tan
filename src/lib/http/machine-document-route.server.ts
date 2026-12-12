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
const removeSetCookieHeader = () => {
  try {
    removeResponseHeader("set-cookie");
  } catch {
    // A direct handler call has no Start response context to update
  }
};

const ifNoneMatch = (request: Request, etag: string) =>
  request.headers
    .get("If-None-Match")
    ?.split(",")
    .some((candidate) => candidate.trim() === "*" || candidate.trim().replace(/^W\//, "") === etag) === true;

// Successful Machine documents already carry their cached strong ETag; revalidation never reads their bodies
const documentResponse = (request: Request, response: Response): Response => {
  const etag = response.headers.get("ETag");
  const cacheable = response.status === 200 && response.headers.get("Cache-Control")?.startsWith("public,") === true;
  const notModified = cacheable && etag !== null && ifNoneMatch(request, etag);

  if (request.method !== "HEAD" && !notModified) return response;

  return new Response(null, { status: notModified ? 304 : response.status, statusText: response.statusText, headers: response.headers });
};

// One Machine document binds both verbs; the finalizer also strips middleware cookie state on failure or interruption
export const machineDocumentHandlers = (document: (request: Request) => Effect.Effect<Response, never, RuntimeServices>) => {
  const handler = ({ request }: { readonly request: Request }): Promise<Response> =>
    RuntimeServer.runPromise(
      document(request).pipe(
        Effect.map((response) => documentResponse(request, response)),
        Effect.ensuring(Effect.sync(removeSetCookieHeader))
      ),
      { signal: request.signal }
    );

  return { GET: handler, HEAD: handler };
};
