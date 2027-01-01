// services, features, and other libraries
import { Context, Effect, Layer, Match, Option, Record } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";
import { cacheSuccessful } from "@/lib/cache";
import { routePageFacts } from "@/features/document-head/domain/route-page-facts";
import { localizedHeads } from "@/features/document-head/domain/localized-heads";

// types
import type { PageHead } from "@/domain/page-head";
import type { MatchChain, PageContent, PageHeadInputFor, RouteMatchState, RoutePage } from "@/features/document-head/domain/route-page-facts";

interface HeadResolution {
  readonly heads: ReturnType<typeof localizedHeads>;
  readonly state: RouteMatchState;
  readonly page: Option.Option<RoutePage>;
}

// constants
import { SITE_LANGUAGE_NAMES, SOURCE_LANGUAGE } from "@/domain/language";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

const EMPTY_ROUTE_HEAD: PageHead = { meta: [], links: [] };

const routeHeadFor = <Content extends PageContent>(
  heads: ReturnType<typeof localizedHeads>,
  state: RouteMatchState,
  page: { readonly address: PageHeadInputFor<Content>["address"]; readonly content: Option.Option<Content> }
): PageHead => heads.route({ page: Option.getOrUndefined(page.content), address: page.address, state });

const routeHead = (heads: ReturnType<typeof localizedHeads>, state: RouteMatchState, routePage: RoutePage): PageHead =>
  Match.value(routePage).pipe(
    Match.discriminatorsExhaustive("type")({
      overview: (page) => routeHeadFor(heads, state, page),
      education: (page) => routeHeadFor(heads, state, page),
      contact: (page) => routeHeadFor(heads, state, page),
      experience: (page) => routeHeadFor(heads, state, page),
    })
  );

// Resolves the negotiated Localizer and composes each Root head or Page head
export class DocumentHead extends Context.Service<DocumentHead>()("my-cv-v4-tan/features/document-head/services/DocumentHead", {
  make: Effect.gen(function* () {
    const source = localizedHeads(SOURCE_LOCALIZER);
    // Only non-source readers resolve a dictionary. Successful lookups live for the runtime; failed lookups retry on each callback.
    const localized = yield* Effect.all(
      Record.map(SITE_LANGUAGE_NAMES, (_, language) =>
        language === SOURCE_LANGUAGE ? cacheSuccessful(Effect.succeed(source)) : cacheSuccessful(Effect.map(resolveLocalizer(language), localizedHeads))
      )
    );

    const resolve = (matches: MatchChain): Effect.Effect<HeadResolution> => {
      const facts = routePageFacts(matches);
      const matchState = facts.state;
      return Effect.map(localized[matchState.language], (heads): HeadResolution => ({ heads, state: matchState, page: facts.page })).pipe(
        Effect.catchTag("LocalizerResolutionError", (error) =>
          Effect.logWarning(`Failed to resolve translations for "${matchState.language}"; serving noindex source metadata`, error).pipe(
            Effect.as<HeadResolution>({ heads: source, state: { ...matchState, indexable: false }, page: facts.page })
          )
        )
      );
    };

    const state = (matches: MatchChain) => Effect.map(resolve(matches), ({ state }) => state);
    const root = (matches: MatchChain) => Effect.map(resolve(matches), ({ heads, state }) => heads.root(state));
    const page = (matches: MatchChain) =>
      Effect.map(resolve(matches), ({ heads, state, page: routePageOption }): PageHead =>
        Option.match(routePageOption, {
          onNone: () => EMPTY_ROUTE_HEAD,
          onSome: (routePage) => routeHead(heads, state, routePage),
        })
      );

    return { state, root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
