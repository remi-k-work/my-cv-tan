// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";
import { headLanguage, rootHead, routeHead } from "@/features/document-head/domain/route-head";

// types
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { MatchChain, RouteHeadSpec } from "@/features/document-head/domain/route-head";

// constants
import { SITE_LANGUAGES } from "@/domain/language";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";

// Resolves the negotiated Localizer and composes each Root head or Page head
export class DocumentHead extends Context.Service<DocumentHead>()("my-cv-v4-tan/features/document-head/services/DocumentHead", {
  make: Effect.gen(function* () {
    // Memoize successful translators for the finite language set, but retry failed lookups on the next head
    const localizers = yield* Cache.makeWith(resolveLocalizer, {
      capacity: SITE_LANGUAGES.length,
      timeToLive: (exit) => (Exit.isSuccess(exit) ? Duration.infinity : Duration.zero),
    });

    const buildLocalized = <A>(matches: MatchChain, build: (localizer: Localizer) => A) => {
      const language = headLanguage(matches);

      return Cache.get(localizers, language).pipe(
        Effect.map(build),
        Effect.catchTag("LocalizerResolutionError", (error) =>
          Effect.logWarning(`Failed to resolve translations for "${language}"; falling back to source`, error).pipe(Effect.as(build(SOURCE_LOCALIZER)))
        )
      );
    };

    const root = (matches: MatchChain) => buildLocalized(matches, (localizer) => rootHead(matches, localizer));
    const page = <TData, TAddress extends PageAddress<string> = PageAddress<string>>(spec: RouteHeadSpec<TData, TAddress>) =>
      buildLocalized(spec.matches, (localizer) => routeHead(spec, localizer));

    return { root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
