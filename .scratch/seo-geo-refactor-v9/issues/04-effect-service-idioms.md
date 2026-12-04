# 04 — Effect service idiom pass

Type: task
Status: resolved
Phase: 4

## Task

Rewrite the services in idiomatic Effect v4 without changing behaviour, spans, or
published bytes.

**Correction from design verification:** do not use `Service.of` in these services.
Their `Shape` is inferred from `make`; `Service.of` inside an inferred-shape `make` is
circular and fails with TS2506/TS7024. `Service.of` only works when the service declares
an explicit `Shape`, which would add six shape interfaces for no runtime gain. Keep the
object-literal returns.

## Changes

1. Keep the existing object-literal returns in all six services: `Data`, `Translations`,
   `HtmlUnavailableFallback`, `DocumentHead`, `TwinDocuments`, `DiscoveryDocuments`.

2. `src/features/document-head/services/document-head.ts`:

   ```ts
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
   });
   ```

   Keep the inferred method types; do not add spans.

3. `src/features/markdown/services/twin-documents.ts` and
   `src/features/discovery/services/discovery-documents.ts`: replace
   `Effect.map(Data, (data) => ({ ... }))` with `Effect.gen`, `const data = yield* Data`,
   and the existing object-literal return. Keep the internal lifecycle helpers and spans.

4. `src/services/translations.ts`: keep `Effect.gen`; leave `localizerFor` as one
   `Effect.map`; keep the object-literal return.

5. `src/features/data/services/data.ts` and
   `src/features/data/services/html-unavailable-fallback.ts`: keep `Effect.sync` as the
   constructor and the object-literal returns. Do not add a generator that never yields.

## Acceptance

- No service gains `Service.of` or an explicit `Shape` interface.
- No new `Effect.fn` span is added.
- `DocumentHead` still resolves the negotiated localizer once per call and composes the
  same `rootHead`/`routeHead`.
- All service tests and the semantic baseline pass.
- `npm test`, `npm run type-check`, `npm run lint`, and `npm run gt:check` green.
- One commit.

## Comments

Implemented in `8d33d7a`. `DocumentHead` now uses `Effect.gen` + `Effect.fnUntraced`;
`TwinDocuments` and `DiscoveryDocuments` use `Effect.gen`. `Data`,
`HtmlUnavailableFallback`, and `Translations` kept their honest constructors. No
`Service.of`, no shape interfaces, and no new spans.

Post-review: `experienceTwin` now uses `Effect.fnUntraced` in `3ec742f`; the service body
remains `Effect.gen`. This follows the Effect guide without adding a span.
