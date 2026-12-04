// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Translations } from "@/services/translations";
import { headLanguage } from "@/features/document-head/domain/helpers";
import { rootHead, routeHead } from "@/features/document-head/domain/route-head";

// types
import type { MatchChain, RouteHeadSpec } from "@/features/document-head/domain/models";

// Resolves the negotiated Localizer and composes each Root head or Page head
export class DocumentHead extends Context.Service<DocumentHead>()("my-cv-v4-tan/features/document-head/services/DocumentHead", {
  make: Effect.gen(function* () {
    const translations = yield* Translations;

    const root = Effect.fnUntraced(function* (matches: MatchChain) {
      const localizer = yield* translations.localizerFor(headLanguage(matches));
      return rootHead(matches, localizer);
    });

    const page = Effect.fnUntraced(function* <TData>(spec: RouteHeadSpec<TData>) {
      const localizer = yield* translations.localizerFor(headLanguage(spec.matches));
      return routeHead(spec, localizer);
    });

    return { root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provideMerge(Translations.layer));
}
