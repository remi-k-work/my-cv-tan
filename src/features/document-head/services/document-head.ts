// services, features, and other libraries
import { Context, Effect, Layer, Record } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";
import { cacheSuccessful } from "@/lib/cache";
import { routeMatchState } from "../domain/route-matches";
import { localizedHeads } from "../domain/localized-heads";

// types
import type { MatchChain, RouteMatchState } from "../domain/route-matches";
import type { DocumentHeadInput, PageContent } from "../domain/page-content";

interface HeadResolution {
  readonly heads: ReturnType<typeof localizedHeads>;
  readonly state: RouteMatchState;
}

// constants
import { SITE_LANGUAGE_NAMES, SOURCE_LANGUAGE } from "@/domain/language";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

// Resolves the negotiated Localizer and composes each Root head or Page head
export class DocumentHead extends Context.Service<DocumentHead>()("my-cv-v4-tan/features/document-head/services/DocumentHead", {
  make: Effect.gen(function* () {
    const source = localizedHeads(SOURCE_LOCALIZER);
    // Only non-source readers resolve a dictionary. Successful lookups live for the runtime; failed lookups retry on a new match chain.
    const localized = yield* Effect.all(
      Record.map(SITE_LANGUAGE_NAMES, (_, language) =>
        language === SOURCE_LANGUAGE ? Effect.succeed(Effect.succeed(source)) : cacheSuccessful(Effect.map(resolveLocalizer(language), localizedHeads))
      )
    );

    // Headers, the root head and the leaf head share one resolution per immutable render lane, including its fallback decision.
    const resolutions = new WeakMap<MatchChain, HeadResolution>();
    const resolve = (matches: MatchChain): Effect.Effect<HeadResolution> =>
      Effect.suspend(() => {
        const cached = resolutions.get(matches);
        if (cached !== undefined) return Effect.succeed(cached);

        const matchState = routeMatchState(matches);
        return Effect.map(localized[matchState.language], (heads): HeadResolution => ({ heads, state: matchState })).pipe(
          Effect.catchTag("LocalizerResolutionError", (error) =>
            Effect.logWarning(`Failed to resolve translations for "${matchState.language}"; serving noindex source metadata`, error).pipe(
              Effect.as<HeadResolution>({ heads: source, state: { ...matchState, indexable: false } })
            )
          ),
          Effect.tap((resolution) => Effect.sync(() => resolutions.set(matches, resolution)))
        );
      });

    const state = (matches: MatchChain) => Effect.map(resolve(matches), ({ state }) => state);
    const root = (matches: MatchChain) => Effect.map(resolve(matches), ({ heads, state }) => heads.root(state));
    const page = <Content extends PageContent>(input: DocumentHeadInput<Content>) =>
      Effect.map(resolve(input.matches), ({ heads, state }) => heads.route({ page: input.page, address: input.address, state }));

    return { state, root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
