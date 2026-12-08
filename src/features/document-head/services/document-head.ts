// services, features, and other libraries
import { Cache, Context, Effect, Layer } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";
import { headLanguage } from "@/features/document-head/domain/route-state";
import { rootHead, routeHead } from "@/features/document-head/domain/route-head";

// types
import type { Localizer } from "@/domain/models";
import type { MatchChain, RouteHeadSpec } from "@/features/document-head/domain/models";

// constants
import { SITE_LANGUAGES } from "@/domain/language";

// Resolves the negotiated Localizer and composes each Root head or Page head
export class DocumentHead extends Context.Service<DocumentHead>()("my-cv-v4-tan/features/document-head/services/DocumentHead", {
  make: Effect.gen(function* () {
    // Keep translator memoization inside its only production consumer; the finite language set
    // shares concurrent loads without exposing a second service interface
    const localizers = yield* Cache.make({ capacity: SITE_LANGUAGES.length, lookup: resolveLocalizer });

    const buildLocalized = <A>(matches: MatchChain, build: (localizer: Localizer) => A) => Effect.map(Cache.get(localizers, headLanguage(matches)), build);

    const root = (matches: MatchChain) => buildLocalized(matches, (localizer) => rootHead(matches, localizer));
    const page = <TData>(spec: RouteHeadSpec<TData>) => buildLocalized(spec.matches, (localizer) => routeHead(spec, localizer));

    return { root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
