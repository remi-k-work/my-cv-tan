// tanstack
import { createIsomorphicFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";

// services, features, and other libraries
import { Array, Effect, Option, pipe } from "effect";
import { RuntimeClient } from "@/lib/runtime-client";
// TanStack removes the server branch and its import graph from client builds
import { serverLoader } from "./pages.server";
import { RpcDataClient } from "@/features/data/rpc/client";
import { requireData } from "@/features/data/domain/required";
import { ExperiencePublication } from "@/features/experience/services/publication";

// types
import type { RpcClientError } from "effect/rpc";
import type { RequiredDataError } from "@/domain/errors";
import type { PageReads } from "@/features/data/domain/models";

// The deferred form of PageReads; RPC errors replace the server errors
export type PageData<E = never> = {
  readonly [K in keyof PageReads]: Effect.Effect<Option.Option<PageReads[K]>, E>;
};

export const loadIndex = Effect.fnUntraced(function* <E>(source: PageData<E>, slug: Option.Option<string>) {
  const publication = yield* ExperiencePublication;

  return yield* pipe(
    slug,
    Option.match({
      onNone: () => loadOverview(source, publication),
      onSome: (slug) => loadExperience(source, publication, slug),
    })
  );
});

// Publishes the overview surface: independent random highlights and experience list reads,
// then crawl-filtered employment and portfolio groups.
const loadOverview = <E>(source: PageData<E>, publication: ExperiencePublication["Service"]) =>
  Effect.gen(function* () {
    const { randomPageHighlights, experienceList } = yield* Effect.all(
      {
        randomPageHighlights: requireData(source.randomPageHighlights, "random page highlights"),
        experienceList: requireData(source.experienceList, "experience list"),
      },
      { concurrency: "unbounded" }
    );
    const { employment, portfolio } = publication.publish(experienceList);
    return { type: "overview" as const, randomPageHighlights, employment, portfolio };
  });

// Publishes a single Experience detail page, defecting to TanStack notFound when the slug is
// unknown or not crawlable so the router's notFound() bypasses typed-error handling.
const loadExperience = <E>(source: PageData<E>, publication: ExperiencePublication["Service"], slug: string) =>
  Effect.gen(function* () {
    const experiences = yield* requireData(source.experienceList, "experience list");

    const experience = Array.findFirst(publication.publish(experiences).all, (experience) => experience.slug === slug);
    // Defect by design so TanStack's notFound() bypasses the loader's typed-error handling
    return yield* Option.match(experience, {
      onNone: () => Effect.die(notFound()),
      onSome: (experience) => Effect.succeed({ type: "experience" as const, experience }),
    });
  });

export const loadEducation = Effect.fnUntraced(function* <E>(source: PageData<E>) {
  const { randomPageHighlights, educationList } = yield* Effect.all(
    {
      randomPageHighlights: requireData(source.randomPageHighlights, "random page highlights"),
      educationList: requireData(source.educationList, "education list"),
    },
    { concurrency: "unbounded" }
  );
  return { type: "education" as const, randomPageHighlights, educationList };
});

export const loadContact = Effect.fnUntraced(function* <E>(source: PageData<E>) {
  const randomPageHighlights = yield* requireData(source.randomPageHighlights, "random page highlights");
  return { type: "contact" as const, randomPageHighlights };
});

// Runs a client loader against the data RPC client, logging failures before rejecting
export const clientLoader = <A, E>(
  use: (source: PageData<RpcClientError.RpcClientError>) => Effect.Effect<A, E, ExperiencePublication>,
  signal?: AbortSignal
) =>
  RuntimeClient.runPromise(
    Effect.gen(function* () {
      const client = yield* RpcDataClient;
      return yield* use({
        randomPageHighlights: client.randomPageHighlights(),
        experienceList: client.experienceList(),
        educationList: client.educationList(),
      });
    }).pipe(Effect.tapError(Effect.logError)),
    { signal }
  );

type PageLoader<Args extends readonly unknown[], A> = <E>(source: PageData<E>, ...args: Args) => Effect.Effect<A, E | RequiredDataError, ExperiencePublication>;

// Selects the server or client branch for a page loader and threads its cancellation signal
const definePageLoader = <Args extends readonly unknown[], A>(use: PageLoader<Args, A>) =>
  createIsomorphicFn()
    .server((signal: AbortSignal | undefined, ...args: Args) => serverLoader((source) => use(source, ...args), signal))
    .client((signal: AbortSignal | undefined, ...args: Args) => clientLoader((source) => use(source, ...args), signal));

export const loaderIndex = definePageLoader(loadIndex);
export const loaderEducation = definePageLoader(loadEducation);
export const loaderContact = definePageLoader(loadContact);
