// services, features, and other libraries
import { Context, Effect, Function, Layer } from "effect";
import { projectPublishedExperiences } from "../domain/publication";

// types
import type { ExperienceList } from "../domain/models";

// Reuse overview publication for each immutable source list without retaining replaced datasets
export class ExperiencePublication extends Context.Service<ExperiencePublication>()("my-cv-v4-tan/features/experience/services/ExperiencePublication", {
  make: Effect.sync(() => ({
    publish: Function.memoize((experiences: ExperienceList) => projectPublishedExperiences(experiences, (experience) => experience)),
  })),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
