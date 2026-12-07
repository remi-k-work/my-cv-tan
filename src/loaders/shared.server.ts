// tanstack
import { getRequest } from "@tanstack/react-start/server";

// services, features, and other libraries
import { Effect } from "effect";
import { RuntimeServer } from "@/lib/runtime-server";
import { requestLanguage } from "@/lib/request-language";
import { Data } from "@/features/data/services/data";
import { HtmlUnavailableFallback } from "@/features/html-unavailable-fallback/services/html-unavailable-fallback";

// types
import type { PageData } from "./pages";

// Runs a server loader against the shared services, logging failures and marking HTML outages before rejecting
export const serverLoader = <A, E>(use: (source: PageData) => Effect.Effect<A, E>, signal?: AbortSignal) => {
  const request = getRequest();
  const language = requestLanguage();

  return RuntimeServer.runPromise(
    Effect.gen(function* () {
      const data = yield* Data;
      const unavailable = yield* HtmlUnavailableFallback;
      const source: PageData = {
        randomPageHighlights: data.randomPageHighlights(language),
        experienceList: data.experienceList(language),
        educationList: data.educationList(language),
      };

      return yield* use(source).pipe(Effect.tapError((error) => Effect.logError(error).pipe(Effect.ensuring(unavailable.mark(request, error)))));
    }),
    { signal }
  );
};
