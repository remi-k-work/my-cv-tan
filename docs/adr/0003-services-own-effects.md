# ADR-0003: Effect services own I/O, state, and runtime boundaries; projections stay pure

Effect services (`Context.Service`) encapsulate all stateful, effectful, and runtime-dependent SEO/GEO boundaries—`Data` (asset decoding and required dataset access), `DocumentHead` (head and localization orchestration for TanStack `head()`, including translator memoization), `UnavailableFallback` (the Unavailable fallback lifecycle: request-scoped HTML 503 tracking, response finalization, both the server page-loader and Start middleware seams, and the required-data recovery decision for Machine documents), `MachineDocumentLifecycle` (the shared Machine-document lifecycle owner: fixed, runtime-cached, and keyed preparation, caching, recovery, not-found handling, and serving), `DiscoveryDocuments`, and `TwinDocuments`—eliminating module-global mutable caches and ambient `translateFor` lookups. Pure projections (`document-head` page/social builders and Structured-data graphs, `unavailable-fallback` fallback outcome builders, `twins` builders, and `discovery` builders) remain pure functions taking explicit inputs such as `Localizer`, so they stay testable without an Effect runtime.

## Considered Options

- **Keep translator memoization and HTML-unavailable request tracking as module-global `Map`/`WeakSet` caches outside Effect**: rejected because it leaked mutable state across requests and required manual priming hooks in `__root.tsx`, `router.tsx`, and every test file.
- **Make pure projections (`document-head` graphs, `twins`, `sitemap`) into Effect services**: rejected because stateless data transforms gain no testability or composability from a runtime dependency.

## Consequences

- TanStack route `head()` callbacks are async and run `DocumentHead` through an isomorphic runtime helper, removing top-level `await` dictionary priming in `router.tsx` and `__root.tsx`.
- React components translate copy directly with `useGT()` and `useMessages()`, removing `pageHeading` and ambient `experienceHeadline` lookups.
- Revisit only if TanStack Router removes `Awaitable` support from `head()`.
