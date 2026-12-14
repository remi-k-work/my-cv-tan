// services, features, and other libraries
import { Context, Effect, Layer, Record } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";
import { cacheSuccessful } from "@/lib/cache";
import { routeMatchState } from "../domain/route-matches";
import { localizedHeads } from "./localized-heads";

// types
import type { RouteHeadInput } from "./localized-heads";
import type { MatchChain, RouteMatchState } from "@/features/document-head/domain/route-matches";
import type { PageContent } from "@/features/document-head/domain/page-content";
import type { PageHead } from "@/features/document-head/domain/page-head";

// constants
import { SITE_LANGUAGE_NAMES } from "@/domain/language";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

// Resolves the negotiated Localizer and composes each Root head or Page head
export class DocumentHead extends Context.Service<DocumentHead>()("my-cv-v4-tan/features/document-head/services/DocumentHead", {
  make: Effect.gen(function* () {
    // TanStack reuses one immutable match chain across the headers and heads in a render lane
    const matchStates = new WeakMap<MatchChain, RouteMatchState>();
    const state = (matches: MatchChain): RouteMatchState => {
      const cached = matchStates.get(matches);
      if (cached !== undefined) return cached;

      const projected = routeMatchState(matches);
      matchStates.set(matches, projected);
      return projected;
    };

    // Create one lazy success-only cache per supported language; failed lookups are retried on the next head
    const projections = yield* Effect.all(
      Record.map(SITE_LANGUAGE_NAMES, (_, language) => cacheSuccessful(Effect.map(resolveLocalizer(language), localizedHeads)))
    );
    const source = localizedHeads(SOURCE_LOCALIZER);

    const buildLocalized = (state: RouteMatchState, build: (heads: ReturnType<typeof localizedHeads>) => PageHead) =>
      projections[state.language].pipe(
        Effect.map(build),
        Effect.catchTag("LocalizerResolutionError", (error) =>
          Effect.logWarning(`Failed to resolve translations for "${state.language}"; falling back to source`, error).pipe(Effect.as(build(source)))
        )
      );

    const root = (state: RouteMatchState) => buildLocalized(state, (heads) => heads.root(state));
    const page = <Content extends PageContent>(input: RouteHeadInput<Content>) => buildLocalized(input.state, (heads) => heads.route(input));

    return { state, root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
