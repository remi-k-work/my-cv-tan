# 02: Return one Page state and consume it in the route head

**What to build:** Every page loader returns one **Page state** keyed by **Page type**. `RouteHeadSpec` carries that state as `page`; each route calls the single `pageHead` dispatcher once. The index route stops mapping `list` to `overview`; its only remaining branch pairs the page state with the route-owned address. Published output is unchanged.

**Blocked by:** 01

**Status:** implemented

- [x] In `src/loaders/pages.ts`, add `PageState` derived from `PageContent` with `randomPageHighlights` added to the static arms.
- [x] `loadIndex` returns `type: "overview"` for no slug and `type: "experience"` for a known slug.
- [x] `loadEducation` returns `type: "education"`; `loadContact` returns `type: "contact"`.
- [x] The index component branches on `loaderData.type === "overview"` instead of `"list"`.
- [x] In `route-head.ts`, rename `RouteHeadSpec.loaderData` to `page` and the generic to `TPage`; `build` receives `page`.
- [x] `routeHead`, `runRouteHead`, and `DocumentHead.page` propagate `TPage`; keep the not-found, unavailable, and leaf-data checks unchanged.
- [x] Index head passes `page: loaderData`; remove the `experience | overview` re-dispatch; pair `overview` with `homeAddress` and `experience` with the route address in one ternary.
- [x] Education and contact heads pass `page: loaderData` and call `pageHead({ ...page, address, ...localizer })` once.
- [x] Update `route-head.test.ts` fixtures from `loaderData` to `page`.
- [x] Update `pages.test.ts` overview assertions and the education/contact page types.
- [x] `npm test -- --run`, `npm run type-check`, and `npm run lint` pass.
