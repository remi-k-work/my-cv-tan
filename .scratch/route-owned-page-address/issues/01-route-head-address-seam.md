# 01: Carry the Page address through the Route head seam

**What to build:** `RouteHeadSpec` carries one **Page address** instead of a bare canonical, and its `build` callback receives the same address. The **Unavailable fallback** reads `address.canonical`. The address type is preserved through `routeHead`, `runRouteHead`, and `DocumentHead.page`, so static routes keep `PageAddress<StaticPagePath>`. Published output is unchanged.

**Blocked by:** None (can start after spec approval)

**Status:** implemented

- [x] `RouteHeadSpec<TData, TAddress extends PageAddress<string> = PageAddress<string>>` exposes `address: TAddress` and `build(loaderData, localizer, address: TAddress)`.
- [x] `routeHead` uses `address.canonical` for the **Unavailable fallback** and keeps the not-found branch empty.
- [x] `runRouteHead` and `DocumentHead.page` propagate `TAddress` without runtime changes.
- [x] `route-head.test.ts` passes Page address fixtures and asserts the fallback canonical comes from `address.canonical`.
- [x] `npm test -- --run`, `npm run type-check`, and `npm run lint` pass.
