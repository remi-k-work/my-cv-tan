// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Translations } from "@/services/translations";
import { headLanguage } from "@/features/document-head/domain/matches";
import { rootHead, routeHead } from "@/features/document-head/domain/route-head";

// types
import type { MatchChain, RouteHeadSpec } from "@/features/document-head/domain/models";

// Resolves the negotiated Localizer and composes each Root head or Page head
export class DocumentHead extends Context.Service<DocumentHead>()("my-cv-v4-tan/features/document-head/services/DocumentHead", {
  make: Effect.gen(function* () {
    const translations = yield* Translations;

    const root = (matches: MatchChain) => Effect.map(translations.localizerFor(headLanguage(matches)), (localizer) => rootHead(matches, localizer));

    const page = <TData>(spec: RouteHeadSpec<TData>) =>
      Effect.map(translations.localizerFor(headLanguage(spec.matches)), (localizer) => routeHead(spec, localizer));

    return { root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Translations.layer));
}
