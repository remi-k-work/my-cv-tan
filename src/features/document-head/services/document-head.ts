// services, features, and other libraries
import { Cache, Context, Duration, Effect, Exit, Layer } from "effect";
import { resolveLocalizer } from "@/lib/gt-translations";
import { rootHead, routeHead } from "@/features/document-head/domain/route-head";

// types
import type { Localizer } from "@/domain/models";
import type { RouteHeadInput, RouteHeadSpec } from "@/features/document-head/domain/route-head";
import type { RouteMatchState } from "@/features/document-head/domain/route-matches";
import type { PageContent, PageHeadInput } from "@/features/document-head/domain/page-content";
import type { PageHead } from "@/features/document-head/domain/page-head";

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

    const buildLocalized = (state: RouteMatchState, build: (localizer: Localizer) => PageHead) =>
      Cache.get(localizers, state.language).pipe(
        Effect.map(build),
        Effect.catchTag("LocalizerResolutionError", (error) =>
          Effect.logWarning(`Failed to resolve translations for "${state.language}"; falling back to source`, error).pipe(Effect.as(build(SOURCE_LOCALIZER)))
        )
      );

    const root = (state: RouteMatchState) => buildLocalized(state, (localizer) => rootHead(state, localizer));
    const page = <Content extends PageContent>({ page, address, state }: RouteHeadInput<Content>) => {
      const spec: RouteHeadSpec = page === null || page === undefined ? { page, address } : { page: { ...page, address } as PageHeadInput };
      return buildLocalized(state, (localizer) => routeHead(spec, state, localizer));
    };

    return { root, page } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
