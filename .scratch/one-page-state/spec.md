# Read one page state in the route head

Status: implemented
Date: 2026-12-10
Scope: Make every page loader return one **Page state** keyed by **Page type**; the route head consumes that state instead of reconstructing the Page type from a loader-only `list | experience` discriminator. Move `PageContent` out of the graph module. Published output, URLs, JSON-LD, Twins, Discovery documents, statuses, headers, and fallback bodies stay unchanged.

## Problem Statement

The loader and the index route's head each decide the **Page type**. `loadIndex` returns a loader-local `list | experience` discriminator; `{-$slug}.tsx` maps `list` to `overview` and calls `pageHead` with a hand-built input. `loadEducation` and `loadContact` return anonymous objects with no Page type at all.

`PageContent`, the Page head's own input union, lives in `page-graphs.ts`, so the Page head imports its input type from the graph builder. The route head receives the typed loader data and the match chain separately, but that duplication is the router's head-context API, not a second source of truth.

The published behavior is correct. The problem is locality and leverage: adding a Page type or changing the loader contract requires coordinated edits in the loader, the route head, the Page head input, and tests. The index route head has two `pageHead` calls with different input shapes, and the `list` discriminator duplicates the `overview` Page type.

## Solution

Every page loader returns one **Page state** keyed by Page type. The route head passes that state to the one `pageHead` dispatcher; no route reconstructs `overview` from `list`.

- Move `PageContent` to `src/features/document-head/domain/models.ts`, beside the Page head and graph taxonomy, and import it there from `page-head.ts`, `page-graphs.ts`, and their tests.
- Define `PageState` in `src/loaders/pages.ts` as the loader-facing superset of `PageContent`: the static arms add `randomPageHighlights`; the Experience arm is unchanged.
- `loadIndex` returns `overview` or `experience`; `loadEducation` returns `education`; `loadContact` returns `contact`.
- Rename `RouteHeadSpec.loaderData` to `page`. `routeHead` still reads `matches` for status and language, and still fails closed on an unresolved chain or a nullish page. The success branch calls `build(page, localizer, address)`.
- Each route calls `runRouteHead` with `page: loaderData` and calls `pageHead` once. The index route's only branch is the address pairing: `overview` uses the home address, `experience` uses the route address.
- Update loader and route surface tests, and add one loader-to-head test.

This is behavior-preserving. Published HTML metadata, canonical and Twin links, JSON-LD values, copy, statuses, headers, Twins, sitemap, **AI index**, and fallback bodies remain the same.

## User Stories

1. As a maintainer, I want the loader to decide the Page type once, so that the route head does not map `list` to `overview`.

2. As a maintainer, I want the loader and the Page head to share the Page content contract, so that adding a Page type fails at one seam.

3. As a maintainer, I want `PageContent` beside the Page head and graph, so that the Page head does not import its input type from a builder.

4. As a route author, I want one `pageHead` call per route, so that I do not branch between head input shapes.

5. As a maintainer, I want the route-owned Page address to keep feeding both the success head and the Unavailable fallback, so that the earlier address contract stays intact.

6. As a test author, I want a loader-to-head test, so that a loader returning `list` or a head expecting a different input fails.

7. As a reviewer, I want all published output frozen, so that this refactor hides no SEO/GEO behavior change.

8. As a maintainer, I want no new service, adapter, ADR, or glossary term, so that this remains an in-process interface change.

## Implementation Decisions

- `PageContent`:
  - Move the union from `page-graphs.ts` to a new `src/features/document-head/domain/models.ts`.
  - The union keeps its current arms:
    ```ts
    export type PageContent =
      | { readonly type: "overview"; readonly experienceList: ExperienceList }
      | { readonly type: "education"; readonly educationList: EducationList }
      | { readonly type: "contact" }
      | { readonly type: "experience"; readonly experience: Experience };
    ```
  - `page-head.ts` imports `PageContent` from `./models`.
  - `page-graphs.ts` imports `PageContent` from `./models` and deletes the local union.
  - `page-graphs.test.ts` imports `PageContent` from `../models`.
  - Do not re-export it from `page-graphs.ts`.

- `PageState`:
  - Define it in `src/loaders/pages.ts` beside `PageData`, derived from `PageContent`:
    ```ts
    type WithHighlights<T> = T & { readonly randomPageHighlights: PageHighlights };

    export type PageState =
      | WithHighlights<Extract<PageContent, { readonly type: "overview" }>>
      | WithHighlights<Extract<PageContent, { readonly type: "education" }>>
      | WithHighlights<Extract<PageContent, { readonly type: "contact" }>>
      | Extract<PageContent, { readonly type: "experience" }>;
    ```
  - The loader state is a structural superset of `PageContent`, so `pageHead` needs no new input type and no cast.
  - Export the union for tests. Do not annotate each loader's return with the full union; each loader keeps its narrow inferred arm.

- Loaders:
  - `loadIndex` overview return: `{ type: "overview" as const, randomPageHighlights, experienceList }`.
  - `loadIndex` experience return stays `{ type: "experience" as const, experience }`.
  - `loadEducation` return: `{ type: "education" as const, randomPageHighlights, educationList }`.
  - `loadContact` return: `{ type: "contact" as const, randomPageHighlights }`.
  - `PageData`, `clientLoader`, `serverLoader`, RPC entries, and the negotiated-language rule stay unchanged.

- Components:
  - The index component branches on `loaderData.type === "overview"` instead of `"list"`.
  - Education and contact components keep destructuring; their new `type` field is present but unread.

- Route head:
  - `RouteHeadSpec` becomes:
    ```ts
    export interface RouteHeadSpec<TPage, TAddress extends PageAddress<string> = PageAddress<string>> {
      readonly page: TPage;
      readonly matches: MatchChain;
      readonly address: TAddress;
      readonly build: (page: NonNullable<TPage>, localizer: Localizer, address: TAddress) => PageHead;
    }
    ```
  - `routeHead` destructures `page`; the not-found branch stays empty; the fallback condition stays `!isIndexableMatchChain(matches) || page === null || page === undefined`; the success branch calls `build(page, localizer, address)`.
  - Keep `isIndexableMatchChain`'s leaf `loaderData` check. A success leaf without data still fails closed even if a page value is supplied.
  - `runRouteHead` and `DocumentHead.page` propagate `TPage`; no runtime behavior changes.

- Routes:
  - Index head:
    ```ts
    head: ({ loaderData, matches, params }) => {
      const homeAddress = staticPageAddress(HOME_PATH);
      const address = params.slug === undefined ? homeAddress : experiencePageAddress(params.slug);

      return runRouteHead({
        page: loaderData,
        matches,
        address,
        build: (page, localizer, address) =>
          pageHead({ ...page, address: page.type === "overview" ? homeAddress : address, ...localizer }),
      });
    },
    ```
  - Education head:
    ```ts
    build: (page, localizer, address) => pageHead({ ...page, address, ...localizer }),
    ```
  - Contact head: same as education.
  - Remove the `if (data.type === "experience")` / `pageHead({ type: "overview", ... })` branch.

- Tests:
  - `route-head.test.ts`: rename the `loaderData` fixture field to `page`; the match entries keep their router `loaderData`. Assertions stay unchanged.
  - `pages.test.ts`: rename the overview case; assert `type: "overview"` for the home state and the new Page type for education and contact.
  - `-surfaces.test.ts`: update inputs to Page-typed states and add the loader-to-head test.
  - `page-graphs.test.ts`: import-path change only.
  - `page-head.test.ts`, `cross-surface-identity.test.ts`, `twin-routes.test.ts`, and `html-unavailable-fallback.test.ts`: no behavior changes; update imports only if type-check requires it.

- Do not change:
  - `Data`, `PageData`, RPC entries, or ADR-0006.
  - `pageHead`, `pageGraph`, `staticPageIdentity`, `experiencePageProjection`, or the Page address policy.
  - The root head, robots policy, Twins, Discovery documents, or fallback bodies.
  - The route-owned Page address contract or the success/fallback agreement test.

- Do not add:
  - A leaf-match read for the page state.
  - A `PageType` alias, a domain-level address table, a path-keyed registry, a second Page head builder, an Effect service, a Layer, or a runtime dependency.
  - An ADR or a glossary term.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. For this change, the seam is the route's `head()` fed by the loader's Page state.

### Loader-to-head seam

Add one test to `src/routes/__tests__/-surfaces.test.ts` that:

1. Runs `loadIndex` against a small `PageData` source with `Option.none()` and `Option.some(sampleEmployment.slug)`.
2. Passes each returned Page state to `headOf(IndexRoute, { loaderData: state, ... })`.
3. Asserts the published home and Experience heads — title, Open Graph type, and canonical link.

This is the contract that fails if a loader returns `list`, or if the route head expects a separately constructed input.

### Loader tests

- `loadIndex` with no slug returns `type: "overview"` with the page highlights and experience list.
- `loadIndex` with a known slug returns `type: "experience"` with the matching experience.
- `loadIndex` with an unknown slug still defects with TanStack `notFound`.
- `loadEducation` returns `type: "education"` with its required datasets.
- `loadContact` returns `type: "contact"` with its required dataset.
- `runServerPageLoader` returns the same Page-typed contact state.

### Existing focused suites

- `route-head.test.ts`: the Page head spec now carries `page`; the fallback and not-found assertions stay.
- `page-head.test.ts`: unchanged; the Page head still receives a `PageContent` arm plus an address.
- `page-graphs.test.ts`: import `PageContent` from the new models module; assertions stay.
- `cross-surface-identity.test.ts` and `twin-routes.test.ts`: unchanged; they already pass Page-typed content to `pageHead`.
- `html-unavailable-fallback.test.ts`: unchanged; the fallback still wins when the loader raises `RequiredDataError`.

No new test file is added. No new adapter is added.

### Verification plan

- `npm test -- --run`
- `npm run type-check`
- `npm run lint`
- `npm run gt:validate`
- `npm run gt:check` (no copy or translation-catalog moves)
- `npm run build`
- `git diff --check`

## Out of Scope

- Reading the Page state from the leaf match instead of the typed `page` argument. TanStack's `head()` already provides the leaf data typed; `MatchChain.loaderData` is `unknown`, so the candidate's leaf read would move the type guarantee into an assertion for no runtime gain. Revisit only if the router forces the head to read match data.
- Changing published metadata, JSON-LD values, URLs, copy, translation catalogs, statuses, headers, canonical policy, robots policy, fallback bodies, Twins, sitemap, or **AI index**.
- Changing `Data`, `PageData`, RPC entries, the negotiated-language rule, or the Page address contract.
- Adding a `PageType` alias, a domain-level address table, a path-keyed registry, a second Page head builder, a service, a Layer, or a runtime dependency.
- Reopening the single `pageHead` dispatcher or the route-owned Page address.
- Adding `hreflang`, a second canonical URL, a localized address, or a Page address for **Downloadable documents**.
- Implementing before this spec and its tickets are approved.

## Further Notes

- Surfaced by the 2026-12-10 architecture review as candidate 2, "Read one page state in the route head."

- The candidate's leaf-match read is deliberately omitted. TanStack's `head()` already gives the leaf data typed, and `MatchChain.loaderData` is `unknown`; reading it would replace type inference with an assertion. The typed `page` argument keeps the same single-page-state contract without that cost.

- `PageState` is a loader-local contract, not a published domain term. `PageContent` remains the Page head and graph contract. The loader state is a structural superset, so the Page head needs no new input type.

- The index route's address ternary is not a Page type re-dispatch. The loader already decided the Page type; the branch only pairs `overview` with the route's home address. The success/fallback agreement test from the route-owned address spec still pins the canonical.

- `PageContent` moves under `src/features/document-head/domain/models.ts` per ADR-0004. The root domain stays feature-free.

- No ADR or glossary change. Cite ADR-0004 for the models placement, ADR-0006 for the unchanged language rule, ADR-0007 and `.scratch/route-owned-page-address/spec.md` for the address contract, and `.scratch/page-type-dispatch/spec.md` for the single dispatcher.
