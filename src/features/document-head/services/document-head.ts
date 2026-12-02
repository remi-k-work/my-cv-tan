// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Translations } from "@/services/translations";
import { headLanguage } from "@/features/document-head/domain/helpers";
import { rootHead } from "@/features/document-head/domain/root-head";
import { routeHead } from "@/features/document-head/domain/route-head";

// types
import type { MatchChain, RouteHeadSpec } from "@/features/document-head/domain/models";

// Orchestrates root and route heads by resolving the negotiated Localizer through Translations
export class DocumentHead extends Context.Service<DocumentHead>()("my-cv-v4-tan/features/document-head/services/DocumentHead", {
  make: Effect.map(Translations, (translations) => {
    const root = (matches: MatchChain) => Effect.map(translations.localizerFor(headLanguage(matches)), (localizer) => rootHead(matches, localizer));

    const route = <TData>(spec: RouteHeadSpec<TData>) =>
      Effect.map(translations.localizerFor(headLanguage(spec.matches)), (localizer) => routeHead(spec, localizer));

    return { root, route } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Translations.layer));
}
