// services, features, and other libraries
import { Effect } from "effect";

// types
import type { RequiredDataError } from "@/features/data/domain/required";

// Response construction stays lazy so concurrent requests never share a Response body
export const recoverUnavailableDocument =
  (logPrefix: string, fallback: () => Response) =>
  <R>(document: Effect.Effect<Response, RequiredDataError, R>): Effect.Effect<Response, never, R> =>
    document.pipe(Effect.catchTag("RequiredDataError", (error) => Effect.logError(`${logPrefix}: ${error.message}`).pipe(Effect.as(fallback()))));
