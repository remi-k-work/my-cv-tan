// services, features, and other libraries
import { Context, Effect, Layer, Predicate } from "effect";

// constants
import { NOINDEX_FOLLOW, NO_STORE, RETRY_AFTER } from "@/lib/http";

// Tracks requests whose HTML loader failed with RequiredDataError so the router middleware
// downgrades their rendered 500 error document to a non-cacheable 503 Unavailable fallback
export class HtmlOutage extends Context.Service<HtmlOutage>()("my-cv-v4-tan/features/data/services/HtmlOutage", {
  make: Effect.sync(() => {
    const unavailableRequests = new WeakSet<Request>();

    const mark = Effect.fnUntraced(function* (request: Request, error: unknown) {
      yield* Effect.sync(() => {
        if (Predicate.isTagged("RequiredDataError")(error)) unavailableRequests.add(request);
      });
    });

    const apply = Effect.fnUntraced(function* (request: Request, response: Response) {
      return yield* Effect.sync(() => {
        // Consume the mark on read so it never outlives the failed loader run it was raised for
        if (!unavailableRequests.delete(request)) return response;

        const isHtml = response.headers.get("content-type")?.includes("text/html") ?? false;
        if (!isHtml) return response;

        const headers = new Headers(response.headers);
        headers.set("Cache-Control", NO_STORE);
        headers.set("X-Robots-Tag", NOINDEX_FOLLOW);
        headers.set("Retry-After", RETRY_AFTER);

        return new Response(response.body, { status: 503, statusText: "Service Unavailable", headers });
      });
    });

    return { mark, apply } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
