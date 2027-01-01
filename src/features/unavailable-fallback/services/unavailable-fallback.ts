// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { isRequiredDataError } from "@/features/unavailable-fallback/domain/required-data";
import { isHtmlResponse, unavailableHtmlResponse } from "@/features/unavailable-fallback//domain/html-response";

// types
import type { RequiredDataError } from "@/domain/errors";
import type { MachineDocumentResponder } from "@/lib/http/machine-documents";

// Tracks required-data failures and applies the Unavailable fallback envelope only to HTML responses
export class UnavailableFallback extends Context.Service<UnavailableFallback>()("my-cv-v4-tan/features/unavailable-fallback/services/UnavailableFallback", {
  make: Effect.sync(() => {
    const unavailableRequests = new WeakSet<Request>();

    // Marks the request as unavailable when its page loader failed with RequiredDataError
    const mark = (request: Request, error: unknown): void => {
      if (isRequiredDataError(error)) unavailableRequests.add(request);
    };

    // Server page-loader wrapper: logs the failure and marks the request as unavailable even if logging fails
    const trackPageLoader = <A, E, R>(request: Request, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
      effect.pipe(Effect.tapError((error) => Effect.logError(error).pipe(Effect.ignoreCause, Effect.ensuring(Effect.sync(() => mark(request, error))))));

    // Consumes the tracking mark once and applies the Unavailable envelope only to HTML responses
    const finalizeResponse = (request: Request, response: Response): Effect.Effect<Response> =>
      Effect.sync(() => {
        if (!unavailableRequests.delete(request)) return response;
        return unavailableHtmlResponse(response);
      });

    // Start request middleware seam: applies only to router-rendered HTML responses and preserves the result shape
    const finalizeRouterResult = <R extends Response | { readonly response: Response }>(request: Request, result: R): Effect.Effect<R> =>
      Effect.suspend(() => {
        const original = result instanceof Response ? result : result.response;
        if (!isHtmlResponse(original)) return Effect.succeed(result);
        return Effect.map(finalizeResponse(request, original), (response) => {
          if (result instanceof Response) return response as R;
          const wrapped: { readonly response: Response } = result;
          return (response === original ? result : { ...wrapped, response }) as R;
        });
      });

    // Shared machine recovery decision: only RequiredDataError becomes an unavailable fallback
    const recoverMachineDocument = <R, E>(
      response: Effect.Effect<MachineDocumentResponder, E, R>,
      recover: (error: RequiredDataError) => Effect.Effect<MachineDocumentResponder, never, R>
    ): Effect.Effect<MachineDocumentResponder, Exclude<E, RequiredDataError & E>, R> =>
      response.pipe(
        Effect.catchIf(
          (error): error is RequiredDataError & E => isRequiredDataError(error),
          (error) => recover(error),
          (error) => Effect.fail(error)
        )
      );

    return { trackPageLoader, finalizeResponse, finalizeRouterResult, recoverMachineDocument };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
