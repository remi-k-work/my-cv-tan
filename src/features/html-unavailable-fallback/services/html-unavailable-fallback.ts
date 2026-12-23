// services, features, and other libraries
import { Context, Effect, Layer, Option, Predicate, Record, String, pipe } from "effect";

// constants
import { UNAVAILABLE_HEADERS } from "@/lib/http/headers";

const isRequiredDataError = Predicate.isTagged("RequiredDataError");

// Checks whether a Response carries an HTML content type
export const isHtmlResponse = (response: Response): boolean =>
  pipe(
    Option.fromNullishOr(response.headers.get("content-type")),
    Option.map(String.includes("text/html")),
    Option.getOrElse(() => false)
  );

// Applies the Unavailable response envelope to an HTML response body
const withUnavailableEnvelope = (response: Response) => {
  const headers = new Headers(response.headers);
  for (const [name, value] of Record.toEntries(UNAVAILABLE_HEADERS)) headers.set(name, value);
  return new Response(response.body, { status: 503, statusText: "Service Unavailable", headers });
};

// Tracks loader failures and applies the Unavailable fallback only to HTML responses whose loader raised RequiredDataError
export class HtmlUnavailableFallback extends Context.Service<HtmlUnavailableFallback>()(
  "my-cv-v4-tan/features/html-unavailable-fallback/services/HtmlUnavailableFallback",
  {
    make: Effect.sync(() => {
      const unavailableRequests = new WeakSet<Request>();

      // Marks the request as unavailable when its loader failed with RequiredDataError
      const mark = (request: Request, error: unknown): void => {
        if (isRequiredDataError(error)) unavailableRequests.add(request);
      };

      // Logs the error and marks the request as unavailable, ensuring marking happens even if logging fails
      const track =
        (request: Request) =>
        <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
          effect.pipe(Effect.tapError((error) => Effect.logError(error).pipe(Effect.ensuring(Effect.sync(() => mark(request, error))))));

      // Consumes the tracking mark once and applies the Unavailable envelope only to HTML responses
      const apply = (request: Request, response: Response) =>
        Effect.sync(() => {
          if (!unavailableRequests.delete(request)) return response;
          if (!isHtmlResponse(response)) return response;
          return withUnavailableEnvelope(response);
        });

      return { track, apply };
    }),
  }
) {
  static readonly layer = Layer.effect(this, this.make);
}
