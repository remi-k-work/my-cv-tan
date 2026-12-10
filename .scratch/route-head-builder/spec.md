# Fold the route head builder into one Page head adapter

Status: implemented
Date: 2026-12-10
Scope: Replace the repeated `pageHead({ ...page, address, ...localizer })` adapter in every HTML route with one overloaded
`pageHeadFor`. The route head seam keeps `build`; published output, URLs, JSON-LD, fallbacks, and tests stay unchanged.

## Problem Statement

Every HTML route supplies a `build` callback that is the same adapter: it spreads the loader page, the resolved
**Localizer**, and the route-owned **Page address** into `pageHead`. The index route adds a third copy with an
`overview`/home-address branch. The join is property-copied in three places, so a change to the Page head input (a new
**Page identity** field, a new address fact) must be mirrored at each call site, and a stale spread silently drops the
field.

The deeper fold — composing inside `runRouteHead` — is blocked by address variance: `pageHead`'s static arm requires
`PageAddress<StaticPagePath>` while `runRouteHead` only knows `TAddress extends PageAddress<string>`. The index route's
`overview`/home-address branch is the type-level narrowing that keeps the static arm honest, not a redundant dispatch.

## Solution

Export one overloaded `pageHeadFor(page, localizer, address)` from the Page head domain. The overloads tie the address
type to the page arm at every call site; the single implementation casts once, because the generic body cannot prove
that pairing itself. Static routes pass `build: pageHeadFor`; the index route passes a small closure that narrows `page`
by its **Page type** and forwards `homeAddress` for `overview`.

This is behavior-preserving. Published metadata, JSON-LD, URLs, canonical and Twin links, statuses, headers, Twins,
sitemap, **AI index**, and fallback bodies remain the same.

## Implementation Decisions

- Add an overloaded `pageHeadFor` to `src/features/document-head/domain/page-head.ts`:
  - `(page: StaticPageContent, localizer: Localizer, address: PageAddress<StaticPagePath>) => PageHead`;
  - `(page: ExperiencePageContent, localizer: Localizer, address: PageAddress<string>) => PageHead`;
  - implementation `(page: PageContent, localizer: Localizer, address: PageAddress<string>) => PageHead`, whose body is
    `pageHead({ ...page, ...localizer, address } as PageHeadInput)`.
- Leave `runRouteHead` unchanged. Its `page` may be `… | undefined` (TanStack's head context), and the overloads infer
  from each route's concrete loader page; constraining `TPage` to `PageContent` would widen that inference and reject
  the nullish page.
- `contact.tsx` and `education.tsx` pass `build: pageHeadFor`.
- `{-$slug}.tsx` passes a closure that narrows `page.type`: `overview` forwards `homeAddress`, otherwise the route
  address, and calls `pageHeadFor` with the narrowed page.
- Keep `pageHead`, `RouteHeadSpec`, `routeHead`, `DocumentHead`, and `runHead`'s behavior unchanged.
- Do not add a test file, glossary term, or ADR.

## Testing Decisions

A good test asserts external behavior through the seam callers cross. The route's `head()` is that seam.

- `route-head.test.ts` stays on the lower `routeHead` with a dummy `build` (match-state and fallback logic).
- `-surfaces.test.ts` stays at the route `head()`; it now exercises `pageHeadFor` through every HTML route.
- Verified with `npm run type-check`, `npm test -- --run`, `npm run lint`, and `npm run build`.

## Out of Scope

- Composing inside `runRouteHead`; that needs an address cast there or a widened `pageHead` static arm.
- Changing `pageHead`, `RouteHeadSpec`, `routeHead`, `DocumentHead`, published output, `Data`, loaders, RPC entries,
  Twins, or Discovery documents.
- A new glossary term, ADR, or test file.

## Further Notes

- The `overview`/home-address branch is type-required: `homeAddress` is a `PageAddress<StaticPagePath>` while the route
  address is a `PageAddress<string>`.
- The single cast lives in `pageHeadFor`'s implementation, where the route pairing guarantee is documented; call sites
  stay cast-free.
- Constraining `runRouteHead`'s `TPage` to `PageContent` was tried and rejected: the head context passes
  `loaderData | undefined`, so the constraint widens the inferred type to the whole `PageContent` union and breaks the
  static overload. The overloads must infer from the concrete route page instead.
- Surfaced by the 2026-12-10 architecture review as candidate 1, "Fold the route head builder back into the seam."