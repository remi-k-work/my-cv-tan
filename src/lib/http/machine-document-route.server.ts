// tanstack
import { removeResponseHeader } from "@tanstack/react-start/server";

// services, features, and other libraries
import { Effect } from "effect";
import { Digest } from "effect/crypto";
import { RuntimeServer } from "../runtime-server";

// types
import type { DiscoveryDocuments } from "@/features/discovery/services/discovery-documents";
import type { TwinDocuments } from "@/features/twins/services/twin-documents";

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

// Cacheable machine documents get a strong representation validator and conditional GET/HEAD handling
const conditionalDocumentResponse = Effect.fnUntraced(function* (request: Request, response: Response) {
  if (
    response.status !== 200 ||
    (request.method !== "GET" && request.method !== "HEAD") ||
    response.headers.get("Cache-Control")?.startsWith("public,") !== true
  )
    return response;

  const digest = yield* Digest.Digest;
  const bytes = yield* Effect.promise(async () => new Uint8Array(await response.arrayBuffer()));
  const etag = `"${yield* digest.digestHex(Digest.sha256, bytes)}"`;
  const headers = new Headers(response.headers);
  headers.set("ETag", etag);

  const notModified =
    request.headers
      .get("If-None-Match")
      ?.split(",")
      .some((candidate) => candidate.trim() === "*" || candidate.trim().replace(/^W\//, "") === etag) === true;

  return new Response(notModified ? null : bytes, { status: notModified ? 304 : response.status, statusText: response.statusText, headers });
});

// One Machine document binds both verbs; the finalizer also strips middleware cookie state on failure or interruption
export const machineDocumentHandlers = (document: (request: Request) => Effect.Effect<Response, never, TwinDocuments | DiscoveryDocuments>) => {
  const handler = ({ request }: { readonly request: Request }): Promise<Response> =>
    RuntimeServer.runPromise(
      document(request).pipe(
        Effect.flatMap((response) => conditionalDocumentResponse(request, response)),
        Effect.map((response) => headResponse(request, response)),
        Effect.ensuring(Effect.sync(removeSetCookieHeader))
      ),
      { signal: request.signal }
    );

  return { GET: handler, HEAD: handler };
};
