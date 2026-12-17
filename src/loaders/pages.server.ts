// tanstack
import { getRequest } from "@tanstack/react-start/server";

// services, features and other libraries
import { Effect } from "effect";
import { RuntimeServer } from "@/lib/runtime-server";
import { requestLanguage } from "@/lib/request-language";
import { Data } from "@/features/data/services/data";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";
import { ExperiencePublication } from "@/features/experience/services/publication";

// types
import type { SiteLanguage } from "@/domain/language";
import type { PageData } from "./pages";

// Runs a server page loader against Data, tracking RequiredDataError for the Unavailable fallback before rejecting
export const runServerPageLoader = <A, E, R>(
  request: Request,
  language: SiteLanguage,
  use: (source: PageData) => Effect.Effect<A, E, R>
): Effect.Effect<A, E, Data | HtmlUnavailableFallback | R> =>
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

export const serverLoader = <A, E>(use: (source: PageData) => Effect.Effect<A, E, ExperiencePublication>, signal?: AbortSignal) =>
  RuntimeServer.runPromise(runServerPageLoader(getRequest(), requestLanguage(), use), { signal });
