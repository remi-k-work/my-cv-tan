// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { notFound } from "@tanstack/react-router";

// services, features, and other libraries
import { Effect, Option } from "effect";
import { RuntimeClient } from "@/lib/runtime-client";
// TanStack removes the server branch and its import graph from client builds
import { RuntimeServer } from "@/lib/runtime-server";
import { requestLanguage } from "@/lib/request-language";
import { Data } from "@/features/data/services/data";
import { RpcDataClient } from "@/features/data/rpc/client";
import { requireData } from "@/features/data/domain/required";
import { experienceFromList } from "@/features/experience/domain/helpers";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";

// types
import type { RpcClientError } from "effect/rpc";
import type { SiteLanguage } from "@/domain/language";
import type { PageHighlights } from "@/features/data/domain/page-highlights";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { EducationList } from "@/features/education/domain/models";

// The localized datasets every page loader reads; RPC errors replace the server errors
export type PageData<E = never> = {
  readonly randomPageHighlights: Effect.Effect<Option.Option<PageHighlights>, E>;
  readonly experienceList: Effect.Effect<Option.Option<ExperienceList>, E>;
  readonly educationList: Effect.Effect<Option.Option<EducationList>, E>;
};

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

  return { type: "list" as const, randomPageHighlights, experienceList };
});

export const loadEducation = <E>(source: PageData<E>) =>
  Effect.all({
    randomPageHighlights: requireData(source.randomPageHighlights, "random page highlights"),
    educationList: requireData(source.educationList, "education list"),
  });

export const loadContact = <E>(source: PageData<E>) =>
  Effect.all({
    randomPageHighlights: requireData(source.randomPageHighlights, "random page highlights"),
  });

// Runs a server page loader against Data, tracking RequiredDataError for the Unavailable fallback before rejecting
export const runServerPageLoader = <A, E>(
  request: Request,
  language: SiteLanguage,
  use: (source: PageData) => Effect.Effect<A, E>
): Effect.Effect<A, E, Data | HtmlUnavailableFallback> =>
  Effect.gen(function* () {
    const data = yield* Data;
    const unavailable = yield* HtmlUnavailableFallback;
    const source: PageData = {
      randomPageHighlights: data.randomPageHighlights(language),
      experienceList: data.experienceList(language),
      educationList: data.educationList(language),
    };

    return yield* use(source).pipe(unavailable.track(request));
  });

const serverLoader = <A, E>(use: (source: PageData) => Effect.Effect<A, E>, signal?: AbortSignal) =>
  RuntimeServer.runPromise(runServerPageLoader(getRequest(), requestLanguage(), use), { signal });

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
