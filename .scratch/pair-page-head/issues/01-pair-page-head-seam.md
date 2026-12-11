# 01: Pair Page content and Page address through the head seam

**What to build:** A known page reaches the Page head as one paired value. The pair carries the Page content arm and the Page address its Page type owns, so the Page head narrows both together and its static branch is cast-free. A mismatched pair is a compile error. The route head spec carries the pair for a known page and a Page address only for the unavailable case; the Unavailable fallback reads the same address as the success head. The index route pairs only when the requested slug and loaded Page type agree, and a disagreement fails closed at the requested canonical. All existing routes and direct callers build paired values. Published output is unchanged.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] `PageHeadInput` pairs each Page content arm with its Page address; Experience content accepts any Page address.
- [x] `pageHead` takes one `PageHeadInput` plus the Localizer; its static branch is cast-free and `pageGraph` stays content-only.
- [x] `RouteHeadSpec` has a known-page arm carrying the pair and an unavailable arm carrying the address; `routeHead` uses the pair's address for both the success head and the Unavailable fallback when a page exists.
- [x] `runRouteHead` and the Document head effect boundary forward the spec without a Page content generic.
- [x] The two Static page routes pair their loader state with the Static Page address; the index route pairs on the requested slug plus the loaded Page type, and its success address never comes from the loaded Experience.
- [x] Direct Page head callers in the cross-surface, Twin route, and route surface suites build paired values; the route head suite's known-page fallback case asserts the fallback uses the pair's address.
- [x] `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`, `npm run gt:check`, and `git diff --check` pass.
