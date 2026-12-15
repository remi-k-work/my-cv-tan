// services, features, and other libraries
import { Context, Effect, Layer, Record } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";
import { cacheSuccessful } from "@/lib/cache";
import { routeMatchState } from "../domain/route-matches";
import { localizedHeads } from "../domain/localized-heads";

// types
import type { MatchChain, RouteMatchState } from "../domain/route-matches";
import type { DocumentHeadInput, PageContent } from "../domain/page-content";

// constants
import { SITE_LANGUAGE_NAMES, SOURCE_LANGUAGE } from "@/domain/language";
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

    const source = localizedHeads(SOURCE_LOCALIZER);
    // Build one reusable reader per language; only non-source readers resolve a dictionary, and failed lookups are retried
    const localized = yield* Effect.all(
      Record.map(SITE_LANGUAGE_NAMES, (_, language) =>
        language === SOURCE_LANGUAGE
          ? Effect.succeed(Effect.succeed(source))
          : Effect.map(cacheSuccessful(Effect.map(resolveLocalizer(language), localizedHeads)), (projection) =>
              projection.pipe(
                Effect.catchTag("LocalizerResolutionError", (error) =>
                  Effect.logWarning(`Failed to resolve translations for "${language}"; falling back to source`, error).pipe(Effect.as(source))
                )
              )
            )
      )
    );

    const root = (matches: MatchChain) => {
      const matchState = state(matches);
      return Effect.map(localized[matchState.language], (heads) => heads.root(matchState));
    };
    const page = <Content extends PageContent>(input: DocumentHeadInput<Content>) => {
      const matchState = state(input.matches);
      return Effect.map(localized[matchState.language], (heads) => heads.route({ page: input.page, address: input.address, state: matchState }));
    };

    return { state, root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
