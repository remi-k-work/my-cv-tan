# ADR-0003: Effect services own I/O, state, and runtime boundaries; projections stay pure

Effect services (`Context.Service`) encapsulate all stateful, effectful, and runtime-dependent SEO/GEO boundaries—`Data` (asset decoding and required dataset access), `Translations` (dictionary loading and translator memoization), `DocumentHead` (head and localization orchestration for TanStack `head()`), `HtmlUnavailableFallback` (request-scoped 503 downgrade tracking), `DiscoveryDocuments`, and `TwinDocuments`—eliminating module-global mutable caches and ambient `translateFor` lookups. Pure projections (`jsonld`, `markdown/format`, `markdown/twins`, `discovery` builders, and pure head/social builders) remain pure functions taking explicit inputs such as `Localizer`, so they stay testable without an Effect runtime.

## Considered Options

- **Keep `Translations` and `HtmlUnavailableFallback` as module-global `Map`/`WeakSet` caches outside Effect**: rejected because it leaked mutable state across requests and required manual priming hooks in `__root.tsx`, `router.tsx`, and every test file.
- **Make pure projections (`jsonld`, `twins`, `sitemap`) into Effect services**: rejected because stateless data transforms gain no testability or composability from a runtime dependency.

## Consequences

- TanStack route `head()` callbacks are async and run `DocumentHead` through an isomorphic runtime helper, removing top-level `await` dictionary priming in `router.tsx` and `__root.tsx`.
- React components translate copy directly with `useGT()`, removing `pageHeading` and `experienceHeadline` ambient lookups.
- Revisit only if TanStack Router removes `Awaitable` support from `head()`.
