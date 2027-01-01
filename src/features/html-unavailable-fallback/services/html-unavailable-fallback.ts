// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { isRequiredDataError } from "@/features/unavailable-fallback/domain/required-data";
import { unavailableHtmlResponse } from "@/features/unavailable-fallback/domain/html-response";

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
          return unavailableHtmlResponse(response);
        });

      return { track, apply };
    }),
  }
) {
  static readonly layer = Layer.effect(this, this.make);
}
