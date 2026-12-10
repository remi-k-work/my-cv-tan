// services, features, and other libraries
import { Context, Effect, Layer, Predicate } from "effect";

// constants
import { UNAVAILABLE_HEADERS } from "@/lib/http/headers";

const isRequiredDataError = Predicate.isTagged("RequiredDataError");

// Tracks loader failures and applies the Unavailable fallback only to HTML responses whose loader raised RequiredDataError
export class HtmlUnavailableFallback extends Context.Service<HtmlUnavailableFallback>()(
  "my-cv-v4-tan/features/html-unavailable-fallback/services/HtmlUnavailableFallback",
  {
    make: Effect.sync(() => {
      const unavailableRequests = new WeakSet<Request>();

      const mark = (request: Request, error: unknown) =>
        Effect.sync(() => {
          if (isRequiredDataError(error)) unavailableRequests.add(request);
        });

      const track =
        (request: Request) =>
        <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
          effect.pipe(Effect.tapError((error) => Effect.logError(error).pipe(Effect.ensuring(mark(request, error)))));

      const apply = (request: Request, response: Response) =>
        Effect.sync(() => {
          if (!unavailableRequests.delete(request)) return response;
          if (!response.headers.get("content-type")?.includes("text/html")) return response;

          const headers = new Headers(response.headers);
          for (const [name, value] of Object.entries(UNAVAILABLE_HEADERS)) headers.set(name, value);
          return new Response(response.body, { status: 503, statusText: "Service Unavailable", headers });
        });

      return { track, apply } as const;
    }),
  }
) {
  static readonly layer = Layer.effect(this, this.make);
}
