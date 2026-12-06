// services, features, and other libraries
import { Effect, Option } from "effect";
import { RequiredDataError } from "@/domain/errors";

// Flattens an Effect of maybe-data into required data without hiding upstream failures
export const requireData = <A, R, E>(data: Effect.Effect<Option.Option<A>, E, R>, dataset: string): Effect.Effect<A, RequiredDataError | E, R> =>
  Effect.flatMap(data, (option) => Effect.fromOption(option, () => new RequiredDataError({ dataset, message: `Required data is unavailable: ${dataset}` })));
