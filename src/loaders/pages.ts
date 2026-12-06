// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";

// services, features, and other libraries
import { Effect, Option } from "effect";
import { clientLoader } from "./shared";
import { serverLoader } from "./shared.server";
import { requireData } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";

// types
import type { Data } from "@/features/data/services/data";

type LocalizedData = Data["Service"];

// The localized datasets every page loader reads; RPC errors replace the server errors
export type PageData<E = never> = {
  readonly [K in "randomPageHighlights" | "experienceList" | "educationList"]: Effect.Effect<Effect.Success<LocalizedData[K]>, E>;
};

const loadIndex = Effect.fnUntraced(function* <E>(source: PageData<E>, slug: Option.Option<string>) {
  if (Option.isSome(slug)) {
    const experiences = yield* requireData(source.experienceList, "experience list");

    return yield* Option.match(experienceFromList(experiences, slug.value), {
      // Defect by design so TanStack's notFound() bypasses the loader's typed-error handling
      onNone: () => Effect.die(notFound()),
      onSome: (experience) => Effect.succeed({ type: "experience" as const, experience }),
    });
  }

  const { randomPageHighlights, experienceList } = yield* Effect.all({
    randomPageHighlights: requireData(source.randomPageHighlights, "random page highlights"),
    experienceList: requireData(source.experienceList, "experience list"),
  });

  return { type: "list" as const, randomPageHighlights, experienceList };
});

const loadEducation = <E>(source: PageData<E>) =>
  Effect.all({
    randomPageHighlights: requireData(source.randomPageHighlights, "random page highlights"),
    educationList: requireData(source.educationList, "education list"),
  });

const loadContact = <E>(source: PageData<E>) =>
  Effect.all({
    randomPageHighlights: requireData(source.randomPageHighlights, "random page highlights"),
  });

export const loaderIndex = createIsomorphicFn()
  .server((slug: Option.Option<string>, signal?: AbortSignal) => serverLoader((source) => loadIndex(source, slug), signal))
  .client((slug: Option.Option<string>, signal?: AbortSignal) => clientLoader((source) => loadIndex(source, slug), signal));

export const loaderEducation = createIsomorphicFn()
  .server((signal?: AbortSignal) => serverLoader(loadEducation, signal))
  .client((signal?: AbortSignal) => clientLoader(loadEducation, signal));

export const loaderContact = createIsomorphicFn()
  .server((signal?: AbortSignal) => serverLoader(loadContact, signal))
  .client((signal?: AbortSignal) => clientLoader(loadContact, signal));
