// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { projectPublishedExperiences } from "../domain/publication";

// types
import type { Experience, ExperienceList } from "../domain/models";
import type { ExperiencePublication as Publication } from "../domain/publication";

// Reuse overview publication for each immutable source list without retaining replaced datasets
export class ExperiencePublication extends Context.Service<ExperiencePublication>()("my-cv-v4-tan/features/experience/services/ExperiencePublication", {
  make: Effect.sync(() => {
    const publications = new WeakMap<ExperienceList, Publication<Experience>>();

    const publish = (experiences: ExperienceList): Publication<Experience> => {
      const cached = publications.get(experiences);
      if (cached !== undefined) return cached;

      const publication = projectPublishedExperiences(experiences, (experience) => experience);
      publications.set(experiences, publication);
      return publication;
    };

    return { publish } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
