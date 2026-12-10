# 01: Fold the route head builder into one Page head adapter

**What to build:** Add an overloaded `pageHeadFor(page, localizer, address)` to the Page head domain and delete the
repeated `pageHead({ ...page, address, ...localizer })` adapter from every HTML route. Static routes pass
`build: pageHeadFor`; the index route narrows `page.type` and forwards `homeAddress` for `overview`. Leave
`runRouteHead` unconstrained so `loaderData | undefined` infers correctly; the overloads infer at each call site.
Published output is unchanged.

**Status:** implemented

- [x] `page-head.ts` exports the `StaticPageContent` / `ExperiencePageContent` overloads plus the casting implementation.
- [x] `run-head.ts` is unchanged; the `pageHeadFor` overloads infer from each route's concrete page.
- [x] `contact.tsx` and `education.tsx` use `build: pageHeadFor`.
- [x] `{-$slug}.tsx` uses a `page.type`-narrowing closure with `homeAddress` for `overview`.
- [x] `npm run type-check`, `npm test -- --run`, `npm run lint`, and `npm run build` pass.
- [x] The diff changes no `pageHead`, `RouteHeadSpec`, `routeHead`, `DocumentHead`, published output, loaders, Twins, or
      Discovery documents.