// services, features, and other libraries
import { Duration, Effect, Exit } from "effect";

// Reuse successful values for the runtime lifetime, but never retain a failed evaluation
export const cacheSuccessful = <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<Effect.Effect<A, E, R>> =>
  Effect.cachedWithTTL(effect, (exit) => (Exit.isSuccess(exit) ? Duration.infinity : Duration.zero));
