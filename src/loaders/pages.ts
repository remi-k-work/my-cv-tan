// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";

// services, features, and other libraries
import { Effect, Option } from "effect";
import { RuntimeClient } from "@/lib/runtime-client";
// TanStack removes the server branch and its import graph from client builds
import { serverLoader } from "./pages.server";
import { RpcDataClient } from "@/features/data/rpc/client";
import { requireData } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";

// types
import type { RpcClientError } from "effect/rpc";
import type { PageHighlights } from "@/features/data/domain/page-highlights";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { EducationList } from "@/features/education/domain/models";
import type { PageContent } from "@/features/document-head/domain/models";

// The localized datasets every page loader reads; RPC errors replace the server errors
export type PageData<E = never> = {
  readonly randomPageHighlights: Effect.Effect<Option.Option<PageHighlights>, E>;
  readonly experienceList: Effect.Effect<Option.Option<ExperienceList>, E>;
  readonly educationList: Effect.Effect<Option.Option<EducationList>, E>;
};

type WithHighlights<T> = T & { readonly randomPageHighlights: PageHighlights };

// Every page loader returns one Page state keyed by Page type; the Page head consumes it directly
export type PageState =
  | WithHighlights<Extract<PageContent, { readonly type: "overview" }>>
  | WithHighlights<Extract<PageContent, { readonly type: "education" }>>
  | WithHighlights<Extract<PageContent, { readonly type: "contact" }>>
  | Extract<PageContent, { readonly type: "experience" }>;

export const loadIndex = Effect.fnUntraced(function* <E>(source: PageData<E>, slug: Option.Option<string>) {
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

  return { type: "overview" as const, randomPageHighlights, experienceList };
});

export const loadEducation = <E>(source: PageData<E>) =>
  Effect.map(
    Effect.all({
      randomPageHighlights: requireData(source.randomPageHighlights, "random page highlights"),
      educationList: requireData(source.educationList, "education list"),
    }),
    ({ randomPageHighlights, educationList }) => ({ type: "education" as const, randomPageHighlights, educationList })
  );

export const loadContact = <E>(source: PageData<E>) =>
  Effect.map(requireData(source.randomPageHighlights, "random page highlights"), (randomPageHighlights) => ({
    type: "contact" as const,
    randomPageHighlights,
  }));

// Runs a client loader against the data RPC client, logging failures before rejecting
export const clientLoader = <A, E>(use: (source: PageData<RpcClientError.RpcClientError>) => Effect.Effect<A, E>, signal?: AbortSignal) =>
  RuntimeClient.runPromise(
    Effect.flatMap(RpcDataClient, (client) =>
      use({
        randomPageHighlights: client.randomPageHighlights(),
        experienceList: client.experienceList(),
        educationList: client.educationList(),
      })
    ).pipe(Effect.tapError(Effect.logError)),
    { signal }
  );

export const loaderIndex = createIsomorphicFn()
  .server((slug: Option.Option<string>, signal?: AbortSignal) => serverLoader((source) => loadIndex(source, slug), signal))
  .client((slug: Option.Option<string>, signal?: AbortSignal) => clientLoader((source) => loadIndex(source, slug), signal));

export const loaderEducation = createIsomorphicFn()
  .server((signal?: AbortSignal) => serverLoader(loadEducation, signal))
  .client((signal?: AbortSignal) => clientLoader(loadEducation, signal));

export const loaderContact = createIsomorphicFn()
  .server((signal?: AbortSignal) => serverLoader(loadContact, signal))
  .client((signal?: AbortSignal) => clientLoader(loadContact, signal));
