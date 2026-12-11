// tanstack
import { removeResponseHeader } from "@tanstack/react-start/server";

// services, features, and other libraries
import { Effect } from "effect";
import { Digest } from "effect/crypto";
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

// Applies strong ETags, conditional requests and HEAD semantics in one response pass
const documentResponse = Effect.fnUntraced(function* (request: Request, response: Response) {
  const head = request.method === "HEAD";
  if (response.status !== 200 || response.headers.get("Cache-Control")?.startsWith("public,") !== true) {
    return head ? new Response(null, { status: response.status, statusText: response.statusText, headers: response.headers }) : response;
  }

  const headers = new Headers(response.headers);
  const respond = (etag: string, body: BodyInit | null) => {
    const notModified = ifNoneMatch(request, etag);
    return new Response(head || notModified ? null : body, { status: notModified ? 304 : response.status, statusText: response.statusText, headers });
  };

  // Services with a request-invariant body already published its strong ETag; only fall back to hashing here
  const etag = headers.get("ETag");
  if (etag !== null) return respond(etag, response.body);

  const digest = yield* Digest.Digest;
  const bytes = yield* Effect.promise(async () => new Uint8Array(await response.arrayBuffer()));
  const computed = `"${yield* digest.digestHex(Digest.sha256, bytes)}"`;
  headers.set("ETag", computed);

  return respond(computed, bytes);
});

// One Machine document binds both verbs; the finalizer also strips middleware cookie state on failure or interruption
export const machineDocumentHandlers = (document: (request: Request) => Effect.Effect<Response, never, RuntimeServices>) => {
  const handler = ({ request }: { readonly request: Request }): Promise<Response> =>
    RuntimeServer.runPromise(
      document(request).pipe(
        Effect.flatMap((response) => documentResponse(request, response)),
        Effect.ensuring(Effect.sync(removeSetCookieHeader))
      ),
      { signal: request.signal }
    );

  return { GET: handler, HEAD: handler };
};
