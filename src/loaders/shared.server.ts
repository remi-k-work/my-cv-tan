// tanstack
import { getRequest } from "@tanstack/react-start/server";

// services, features, and other libraries
import { Effect, Option } from "effect";
import { getLocale } from "gt-tanstack-start";
import { RuntimeServer } from "@/lib/runtime-server";
import { Data } from "@/features/data/services/data";
import { HtmlUnavailableFallback } from "@/features/data/services/html-unavailable-fallback";
import { preferredLanguageFromLocale } from "@/domain/language";

// types
import type { SiteLanguage } from "@/domain/language";
import type { PageData } from "./pages";

// Binds the Data service to one language, producing the same Effect-valued surface the RPC client exposes
const fromData = (data: Data["Service"], language: SiteLanguage): PageData => ({
  randomPageHighlights: data.randomPageHighlights(Option.some(language)),
  experienceList: data.experienceList(Option.some(language)),
  educationList: data.educationList(Option.some(language)),
});

// Runs a server loader against the shared services, logging failures and marking HTML outages before rejecting
export const serverLoader = <A, E>(use: (source: PageData) => Effect.Effect<A, E>, signal?: AbortSignal) => {
  const request = getRequest();

  return RuntimeServer.runPromise(
    Effect.gen(function* () {
      const data = yield* Data;
      const unavailable = yield* HtmlUnavailableFallback;

      return yield* use(fromData(data, preferredLanguageFromLocale(getLocale()))).pipe(
        Effect.tapError((error) => Effect.logError(error).pipe(Effect.ensuring(unavailable.mark(request, error))))
      );
    }),
    { signal }
  );
};
