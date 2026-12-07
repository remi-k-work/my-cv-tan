# Request language at the data seam

Status: implemented
Date: 2026-12-07
Scope: `Data`'s localized reads, the server page loader and data RPC entries, the English source reads used by Machine documents, and their tests. Page heads, React rendering, the root GT provider, JSON-LD, HTTP envelopes, and published URL or metadata behavior are unchanged.

## Problem Statement

The glossary defines a **Localizer** as the resolved site language and translation behavior used to produce one localized projection "without reading ambient translation state." The Page head path honors that: `DocumentHead` reads the language from the root match and asks `Translations` for the Localizer. The data path does not. `Data` calls `getLocale()` inside `selectAsset`, so its interface — `experienceList: Effect<Option<ExperienceList>>` — hides the language each read will return.

GT's server `getLocale()` is request-scoped (an `AsyncLocalStorage` store installed by `gtMiddleware`), so this is not state leaking between requests. It is an interface that hides the wrong thing: an input rather than an implementation. The costs are concrete:

- A caller cannot tell from the interface which language a read selects.
- The data tests must mock `gt-tanstack-start` to vary the locale.
- `Data` exposes `sourceExperienceList` and `sourceEducationList` so English Machine documents can obtain required data. Those members duplicate the same asset selection with a second failure shape.
- A change to how the request language is negotiated has no single data-side owner.

## Solution

Resolve the negotiated `SiteLanguage` once at each data entry and make it an explicit input to **Data**:

- `serverLoader` resolves the language once and builds the three localized `PageData` effects route loaders already consume.
- The data RPC handler resolves the language once per handler invocation and passes it to the read.
- A single narrow adapter, `requestLanguage()`, maps GT's request-scoped locale to `SiteLanguage`.
- `Data` reads take the `SiteLanguage` explicitly and no longer import GT.
- The `source*` read family is deleted. Each Machine-document module derives its English required reads locally with `SOURCE_LANGUAGE` and the existing `requireData` helper.

The **Page head** path, React rendering, and the root GT provider do not change. `DocumentHead` keeps `headLanguage(matches)`; `__root.tsx` keeps its own locale read because it needs the raw GT locale for `getTranslationsSnapshot` and `GTProvider`; React keeps `useGT`, `useMessages`, and `useLocale` as ADR-0003 requires.

This is a behavior-preserving change. The published **Negotiated HTML**, **Twin**, and **Discovery document** outputs, statuses, headers, canonical URLs, and fallbacks remain the same.

ADR-0006 records the decision and its reversal of the v11 request-lazy data decision.

## User Stories

1. As a maintainer, I want **Data**'s interface to name the language it selects, so that a read cannot silently depend on ambient request state.

2. As a maintainer, I want one named adapter from GT's request locale to `SiteLanguage`, so that the server loader and the data RPC handler do not duplicate the mapping.

3. As a maintainer, I want the English required reads derived where Machine documents use them, so that **Data** exposes one read family and the source policy stays local.

4. As a test author, I want to call a **Data** read with `"en"` or `"pl"` directly, so that I do not mock a framework module to test asset selection.

5. As a test author, I want a read created with a language to keep that language, so that the explicit input is proven rather than inferred.

6. As a route owner, I want `PageData` to keep its three-effect shape, so that route loaders and the client loader do not change.

7. As a visitor, I want the data in a **Negotiated HTML** response to keep matching the language of its **Page head**, so that the body and metadata stay in the same language.

8. As a search engine or AI fetcher, I want the English Machine documents to stay English and keep their unavailable fallback, so that no published machine Surface changes.

9. As a reviewer, I want the reversal of v11 decision 2 recorded as ADR-0006, so that the new rule is explicit and future edits do not silently restore the ambient read.

10. As a future architect, I want the root GT read, the head read, and the data read to remain separate entry reads over one language concept, so that we do not invent a router-context language that Page heads cannot share.

## Implementation Decisions

- Add `src/lib/request-language.ts` with a single export:

  ```ts
  requestLanguage(): SiteLanguage
  ```

  It composes `getLocale()` from `gt-tanstack-start` with `preferredLanguageFromLocale` from `@/domain/language`. The root loader does not use it because it also needs the raw GT locale. Import it only from server-only modules; it must not reach the client bundle.

- `src/features/data/services/data.ts`:
  - remove the `getLocale`, `preferredLanguageFromLocale`, `SOURCE_LANGUAGE`, and `requireData` imports;
  - parameterize `randomPageHighlights`, `experienceList`, and `educationList` with `SiteLanguage`;
  - delete `sourceExperienceList` and `sourceEducationList`;
  - keep the existing asset decoding and Effect laziness, including `Effect.suspend` for the random read.

- `src/loaders/pages.ts`: keep `PageData` as the three-effect route-loader interface. Its type may become explicit rather than a mapped type over `Data`, but its members and their success types do not change.

- `src/loaders/shared.server.ts`: call `requestLanguage()` once, build the three localized effects from `Data`, and pass that `PageData` to `use`. Do not change the loader error handling, request marking, or abort behavior.

- `src/features/data/rpc/handlers.server.ts`: each handler resolves the language when it runs and passes it to the read, e.g. `Effect.suspend(() => data.experienceList(requestLanguage()))`. The handler layer may still be acquired once; no RPC payload field, middleware, or router context is added. Update the module comment that currently describes the read as resolving its own language.

- `src/features/markdown/services/twin-documents.ts` and `src/features/discovery/services/discovery-documents.ts`: derive their English required reads locally, e.g. `requireData(data.experienceList(SOURCE_LANGUAGE), "experience list")`. Keep the existing 503 recovery and span names.

- Do not change `src/routes/**`, `src/features/document-head/**`, `src/services/translations.ts`, `src/lib/gt-translations.ts`, or any React module.

- Do not add a shared source adapter, a registry, or a second Machine-document lifecycle. ADR-0005 remains unchanged.

- Do not change copy, translation catalogs, URLs, headers, statuses, canonical URLs, robots policy, JSON-LD, or fallback bodies.

- No glossary change. The existing **Localizer**, **Source language**, and **Negotiated HTML** entries cover the vocabulary; "negotiated language" is used in the ADR as a descriptive phrase, not as a new code term.

## Testing Decisions

A good test asserts behavior through the seam callers cross. For this change that means the **Data** interface, the Machine-document modules, and the existing route and head suites, not private composition details.

### Data module

Rewrite `src/features/data/services/__tests__/data.test.ts`:

- remove the `gt-tanstack-start` mock and the `getLocale` import;
- call `experienceList("en")`, `experienceList("pl")`, `randomPageHighlights("en")`, and the education read with explicit languages;
- keep the existing cross-language identity assertion;
- replace the "request locale when they execute" test with a captured-language test: create a read with `"pl"`, then create another read with `"en"`, and assert the first still returns Polish. This proves the language is an input captured by the read, not ambient state read later.

### Request adapter

Add `src/lib/__tests__/request-language.test.ts`, a focused test for `requestLanguage()` that mocks GT's `getLocale` once and asserts a regional tag maps to its `SiteLanguage` and an unsupported tag falls back to English. The mapper itself is already covered by `gt-translations.test.ts`; this test proves the adapter is wired to GT's request read. This is the only new GT mock; the **Data** tests must not mock GT.

### Machine-document modules

- Update `src/testing/data.ts` so the unavailable **Data** double returns `Effect.succeedNone` from all three reads. `requireData` then produces the same `RequiredDataError` and the Twin 503 test remains meaningful.
- Update `src/features/discovery/services/__tests__/discovery-documents.test.ts` so its **Data** double exposes parameterized reads. Assert that the discovery reads receive `SOURCE_LANGUAGE` and that the education read is never called.
- Keep `twin-routes.test.ts` and `discovery-routes.test.ts` unchanged; they prove the published English documents through the real route handlers.

### Route and head coverage

Keep `src/routes/__tests__/-surfaces.test.ts` and the document-head suites unchanged. They already prove the published **Page head**, localized H1, canonical, robots, and fallback behavior. This change must not alter their expectations.

Update `src/features/html-unavailable-fallback/__tests__/html-unavailable-fallback.test.ts` only to mock `requestLanguage()`: the suite drives `serverLoader` without a GT request scope, so the real adapter would throw. Its fallback assertions stay unchanged.

### Residual gap

No existing harness exercises `serverLoader` or the data RPC handler with a real request scope. The two entry changes are one line each and are type-checked; the adapter has its own test, and **Data** selection has focused tests. This pass does not add a new server-loader or RPC harness. If end-to-end entry proof is required, the next step is one route-level request test at the highest existing seam, not a new test-only adapter.

### Verification plan

- `npm test -- --run`
- `npm run type-check`
- `npm run lint`
- `npm run gt:validate`
- `npm run gt:check` (no copy moves; catalogs unchanged)
- `npm run build` (the client bundle gains no server-only adapter)
- `git diff --check`

## Out of Scope

- A per-navigation router-context language and a language field in the data RPC payload.
- A `useLocalizer` hook or any change to `useGT`, `useLocale`, or `useMessages`.
- Changing `DocumentHead`, `headLanguage`, the root loader's `locale`/`language` values, or the Page head builders.
- Passing a `Localizer` to **Data**, or making **Data** translate copy.
- A new Machine-document registry, shared lifecycle, or shared source adapter.
- Changing copy, translation catalogs, URLs, headers, statuses, canonical URLs, robots policy, JSON-LD, or fallback bodies.
- Updating the glossary or reopening the ADR-0001 through ADR-0005 decisions. ADR-0002's mechanism sentence is corrected and ADR-0006 records the change.
- Implementation tickets or code changes in this pass; this spec stops for review.

## Further Notes

- The root loader's GT read is a provider entry, not a hidden data input. It must keep returning the raw locale for `GTProvider` and the resolved `language` for `headLanguage(matches)`.

- An SSR page will still read the locale twice: once in the root loader and once in `serverLoader`. A client data navigation resolves the language once per data RPC handler it invokes, so a page loader that reads two or three datasets resolves it that many times; a router invalidation can rerun the root loader as well. "Per data entry" is the deliberate invariant; a literal one-read-per-request rule would require the router-context and RPC-payload changes rejected above.

- `PageData`'s type may need an explicit three-effect shape because `Data`'s members become functions. That is a type-level adjustment; the route-loader interface is unchanged.

- The data RPC handler's `Effect.suspend` keeps the ambient read at execution time, inside the request scope GT establishes, while the language remains an explicit argument to **Data**.

## Result

Implemented. **Data**'s three reads take `SiteLanguage` and no longer import GT or expose the source-prefixed family. `serverLoader` resolves `requestLanguage()` once and builds the three localized `PageData` effects; each data RPC handler resolves the language with `Effect.suspend` when it executes. `TwinDocuments` and `DiscoveryDocuments` derive their English required reads locally. `PageData` is an explicit three-effect type with unchanged members and success types.

The data tests use explicit `"en"`/`"pl"`, prove captured language, and no longer mock GT; the adapter has its own focused test, and the fallback suite mocks the adapter because it has no GT request scope. Verification passed: 39 test files / 181 tests, type-check, lint, formatting, `gt:validate`, `gt:check`, build, and `git diff --check`. The built client contains no server-only request-language adapter. ADR-0006 remains accepted; ADR-0002's mechanism sentence was corrected to the consumer-side derivation, and no glossary or other ADR changed.
