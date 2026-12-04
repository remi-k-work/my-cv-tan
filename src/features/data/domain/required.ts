// services, features, and other libraries
import { Effect, Option, Schema } from "effect";

export class RequiredDataError extends Schema.TaggedError<RequiredDataError, { readonly brand: unique symbol }>()("RequiredDataError", {
  dataset: Schema.String,
  message: Schema.String,
}) {}

// Flattens an Effect of maybe-data into required data without hiding upstream failures
export const requireData = <A, R, E>(data: Effect.Effect<Option.Option<A>, E, R>, dataset: string): Effect.Effect<A, RequiredDataError | E, R> =>
  Effect.flatMap(data, (option) => Effect.fromOption(option, () => new RequiredDataError({ dataset, message: `Required data is unavailable: ${dataset}` })));
