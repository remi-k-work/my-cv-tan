# Route-owned Page address for every Page head

Status: implemented
Date: 2026-12-10
Scope: Make the route the single binder of its **Page address**; the Route head spec carries that address to both the successful **Page head** and the **Unavailable fallback**; delete the Page type-to-path inverse table. Published output, URLs, JSON-LD values, Twins, Discovery documents, statuses, headers, and fallback bodies stay unchanged.

## Problem Statement

The glossary calls the **Page head** route-owned, and the earlier Page address spec made it consume a **Page address**. The Page type dispatch refactor kept one `pageHead` dispatcher but moved address derivation back inside it: the static arm maps **Page type** to a Static page path through a private `PAGE_PATH_BY_TYPE` table, then calls `staticPageAddress`. That table is an inverse of `STATIC_PAGES`' path-to-type mapping. Meanwhile every route separately builds a canonical from `staticPageAddress` or `experiencePageAddress` for the **Unavailable fallback**.

One response can therefore contain two Page addresses derived by two code paths: the fallback's canonical comes from the route, and the success head's address comes from the Page head. Nothing in the modules makes them agree. The cross-surface suite compares the success head to a separately constructed address, but never to the fallback. For an **Experience** page, the success head derives its address from the loaded Experience's slug while the fallback derives it from the requested slug; they coincide only because the loader matches slugs exactly.

The published behavior is correct. The problem is locality and leverage: adding a Static page or changing an address convention requires editing a parallel table and every route's fallback expression, and a future edit can publish a success head whose canonical differs from the canonical its own fallback would publish.

## Solution

The route binds one **Page address** and hands it through the Route head seam:

- `RouteHeadSpec` carries `address` instead of `canonical`, and its `build` callback receives the same address. `unavailableHead` reads `address.canonical`. The spec, `routeHead`, `runRouteHead`, and `DocumentHead.page` are generic over the address type, so static routes keep `PageAddress<StaticPagePath>` while the index route carries `PageAddress<string>`.
- `pageHead` stays one dispatcher. Its input becomes a discriminated union: static content requires `PageAddress<StaticPagePath>`; Experience content requires `PageAddress<string>`. The static arm uses `staticPageIdentity(address, localizer)`. The Experience arm takes its canonical from the route address and its title, description, and language from `experiencePageProjection`.
- `PAGE_PATH_BY_TYPE` is deleted. No domain-level address table replaces it; each static route calls `staticPageAddress(PATH)` beside the path literal it already imports.
- The index route builds an Experience address from the requested slug. For `/`, it keeps a narrow `homeAddress` alias so the success head and the fallback consume the same object.
- The route surface suite adds one case per HTML route asserting that the successful head's canonical and the **Unavailable fallback**'s canonical are identical.

This is behavior-preserving. Published HTML metadata, canonical and Twin links, JSON-LD values, copy, statuses, headers, Twins, sitemap, **AI index**, and fallback bodies remain the same. It restores the Page address input that the Page address spec established while keeping the single Page head dispatcher that the Page type dispatch spec established.

## User Stories

1. As a visitor, I want the successful page and its **Unavailable fallback** to cite the same **Canonical URL**, so that an outage does not change the identity of the page I requested.

2. As a search engine, I want one canonical per response, so that the fallback and the success head cannot index two addresses for one page.

3. As an AI fetcher, I want the canonical and **Twin** links to come from the route's **Page address**, so that citations stay stable when the Page head changes.

4. As a maintainer, I want one Page address per route, so that I do not maintain a second derivation inside the Page head.

5. As a maintainer, I want the Page type-to-path inverse table deleted, so that adding a Static page does not require a parallel table entry.

6. As a maintainer, I want static routes to keep `PageAddress<StaticPagePath>`, so that the Page head's static arm is type-checked without a cast.

7. As a maintainer, I want the index route's home alias to feed both the success head and the fallback, so that `/` cannot diverge without a test failing.

8. As a maintainer, I want an Experience address to come from the requested slug, so that the canonical names the URL the visitor requested, not a loaded-data anomaly.

9. As a maintainer, I want the Experience identity's canonical to come from the route address, so that `experiencePageProjection` remains the source of title, description, language, and screenshot only.

10. As a maintainer, I want one `pageHead` dispatcher, so that the **Page type** taxonomy stays shared and routes do not choose between family-specific head builders.

11. As a test author, I want the route surface suite to compare success and fallback canonicals, so that the agreement is an asserted contract rather than a convention.

12. As a test author, I want the existing cross-surface identity suite to pass the addresses it already computes into `pageHead`, so that no second seam is added.

13. As a reviewer, I want all published output frozen, so that this refactor hides no SEO/GEO behavior change.

14. As a future contributor, I want no new Effect service, path registry, or ADR, so that this remains a pure in-process interface change.

## Implementation Decisions

- `RouteHeadSpec<TData, TAddress extends PageAddress<string> = PageAddress<string>>`:
  - `address: TAddress` replaces `canonical: string`.
  - `build: (loaderData: NonNullable<TData>, localizer: Localizer, address: TAddress) => PageHead`.
  - `routeHead` reads `address.canonical` for `unavailableHead`; the not-found branch stays empty.
  - `runRouteHead` and `DocumentHead.page` propagate `TAddress`; no runtime behavior changes.

- `pageHead` input union in `page-head.ts`:
  - Static: `Localized<Extract<PageContent, { readonly type: StaticPageType }>> & { readonly address: PageAddress<StaticPagePath> }`.
  - Experience: `Localized<Extract<PageContent, { readonly type: "experience" }>> & { readonly address: PageAddress<string> }`.
  - The dispatcher still branches on `input.type`; the private arms keep their current names (`staticPageHead`, `experiencePageHead`) and take the precise union arms.

- Rename the private assembler input currently called `PageHeadInput` to `PageHeadAssembly`, so the exported `pageHead` parameter can be named `PageHeadInput` without ambiguity. `buildPageHead` and `socialCardMeta` take `PageHeadAssembly`; no behavior changes.

- Static arm:
  - Delete `PAGE_PATH_BY_TYPE` and the `HOME_PATH`, `EDUCATION_PATH`, and `CONTACT_PATH` imports it needs.
  - `const identity = staticPageIdentity(input.address, input)`.
  - `buildPageHead({ address: input.address, identity: { ...identity, translate: input.translate }, ... })`.

- Experience arm:
  - Keep `experiencePageProjection(input.experience, input)` for title, description, language, and screenshot.
  - Compose the identity explicitly: `{ canonical: input.address.canonical, title: projection.title, description: projection.description, language: projection.language, translate: input.translate }`.
  - Do not spread `projection` into the identity; its own address fields are computed for Twins and focused tests, not published by the Page head.
  - `buildPageHead` receives `input.address`, so the canonical link, `og:url`, and Twin link all read the route address.

- Routes:
  - `education.tsx`: `const address = staticPageAddress(EDUCATION_PATH);` in the head callback; pass it to `runRouteHead` and use it in `build`.
  - `contact.tsx`: same with `CONTACT_PATH`.
  - `{-$slug}.tsx`:
    ```ts
    const homeAddress = staticPageAddress(HOME_PATH);
    const address = params.slug === undefined ? homeAddress : experiencePageAddress(params.slug);
    ```
    Pass `address` to `runRouteHead`. In `build`, the `experience` branch uses the received `address`; the `list` branch uses `homeAddress` and passes `type: "overview"`. Remove the separate canonical expression.
  - No route constructs an address inside `build` for the page it already bound.

- Tests:
  - `route-head.test.ts`: replace `canonical` fixtures with Page address fixtures; assert the fallback link uses `address.canonical`.
  - `page-head.test.ts`: pass `staticPageAddress(HOME_PATH)`.
  - `cross-surface-identity.test.ts`: pass the `address` already computed for each Static page and for the sample Experience; assertions stay unchanged.
  - `twin-routes.test.ts`: pass `staticPageAddress(path)` for the three Static pages.
  - `-surfaces.test.ts`: pass `experiencePageAddress(sampleEmployment.slug)` for the malicious-content head; add the success/fallback equality table.

- Do not change `PageContent`, `pageGraph`, `experiencePageProjection`, `experiencePageReference`, `staticPageIdentity`, `staticPage`, `Data`, `PageData`, loaders, RPC entries, Twins, Discovery documents, the root head, robots policy, or JSON-LD values.

- Do not add an ADR or glossary term. Cite ADR-0007 and `.scratch/page-addresses/spec.md` for the address contract; cite `.scratch/page-type-dispatch/spec.md` for the single dispatcher.

- Do not add a domain-level address table, a second Page head builder, a path-keyed registry, or an Effect service.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. For this change, the seam is the route's `head()` and the behavior is the two heads it can publish: the successful Page head and the Unavailable fallback.

### Route agreement seam

Add to `src/routes/__tests__/-surfaces.test.ts` one table over the four HTML routes that calls `head()` once with success data and once with `matchStatus: "error"`, then asserts the canonical links are identical. Include an index route case with an Experience slug, not only `/`. This is the contract that fails if a second derivation returns.

### Existing focused suites

- `route-head.test.ts`: the spec now requires an address; the fallback assertions remain.
- `page-head.test.ts`: add the address; the complete home social-card assertion stays.
- `cross-surface-identity.test.ts`: pass the addresses; no assertion changes.
- `-surfaces.test.ts`: pass the address for the malicious-content head; keep the published expectations.
- `twin-routes.test.ts`: pass the addresses; no assertion changes.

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

- The other architecture candidates: deriving `PageData` from `Data`, one page state for the route head, and a complete **Structured-data graph** builder.
- Changing `Data`, `PageData`, loaders, loader discriminators, RPC entries, or the negotiated-language rule. ADR-0006 remains unchanged.
- Changing `PageContent`, `pageGraph`, `experiencePageProjection`, `experiencePageReference`, `staticPageIdentity`, or `staticPage`.
- Changing published metadata, JSON-LD values, URLs, copy, translation catalogs, statuses, headers, canonical policy, robots policy, fallback bodies, Twins, sitemap, or **AI index**.
- Adding `hreflang`, a second canonical URL, a localized address, or a Page address for **Downloadable documents**.
- Adding a domain-level address table, a second Page head builder, a path-keyed registry, an Effect service, a Layer, or a runtime dependency.
- Reopening the **Page address** glossary entry, ADR-0007, or the Page address spec.
- Implementing before this spec and its ticket breakdown are approved.

## Further Notes

- The glossary already calls the Page head route-owned; this change makes the address ownership literal.

- The Page type dispatch spec's single dispatcher is preserved; only the address input returns. The four static content variants keep their Page type discriminant.

- The `homeAddress` alias is not a second derivation: when `params.slug` is absent, `address` and `homeAddress` are the same object. The agreement test pins that if the conditional changes.

- The Experience projection still computes its own address for Twins and its focused tests. The Page head deliberately ignores those address fields and takes the route's canonical. This is a discarded value, not a second published source.

- Surfaced by the 2026-12-10 architecture review as candidate 1, "Bind the Page address once, at the route."

- Revisit if a Page type needs an address that cannot be expressed by the content variant's path type, or if a route needs to publish a Page head without a Page address.
