// tanstack
import { getRequest } from "@tanstack/react-start/server";

// services, features and other libraries
import { Effect } from "effect";
import { RuntimeServer } from "@/lib/runtime-server";
import { requestLanguage } from "@/lib/request-language";
import { Data } from "@/features/data/services/data";
import { deriveServerPageData } from "@/features/data/domain/page-data";
import { UnavailableFallback } from "@/features/unavailable-fallback/services/unavailable-fallback";

// types
import type { SiteLanguage } from "@/domain/language";
import type { PageData } from "@/features/data/domain/page-data";

// Runs a server page loader against Data, tracking RequiredDataError for the Unavailable fallback before rejecting
export const runServerPageLoader = Effect.fnUntraced(function* <A, E>(
  request: Request,
  language: SiteLanguage,
  use: (source: PageData) => Effect.Effect<A, E>
) {
  const data = yield* Data;
  const fallback = yield* UnavailableFallback;
  const source: PageData = deriveServerPageData(data, language);

  return yield* fallback.trackPageLoader(request, use(source));
});

export const serverLoader = <A, E>(use: (source: PageData) => Effect.Effect<A, E>, signal?: AbortSignal) =>
  RuntimeServer.runPromise(runServerPageLoader(getRequest(), requestLanguage(), use), { signal });
