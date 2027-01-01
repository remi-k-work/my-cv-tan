# 02: Route DocumentHead and route heads through route page facts

Part of the [route-page-facts spec](../spec.md).

**What to build:** Migrate `DocumentHead`, route head callbacks, and response headers onto the route page facts module, then delete the old page-content and route-match modules and the old route-match export. `DocumentHead.state`, `.root`, and `.page` take the match chain and derive route facts once per call; `.page` no longer takes separately narrowed content and address inputs. Localizer resolution, the success-only cache, concurrent success sharing, failure logging and source-copy fallback, forced non-indexable failure state, per-callback retry, and the head trigger policy stay unchanged: not-found returns the empty route head; missing content, non-indexable state, or Localizer failure returns the unavailable **Page head** with the route canonical; indexable content returns the full **Page head**. Root and page route head callbacks become match-chain-only and no longer narrow loader data or choose addresses; root response headers keep the existing `DocumentHead` state path so a failed dictionary resolution still suppresses indexing in heads and headers together. `localizedHeads`, its Root head and content-keyed **Page head** caches, and the **Unavailable fallback** **Page head** stay unchanged. Move imports to route page facts, update `DocumentHead` service tests to the match-chain call shapes and cover the page-head branches over derived facts, update type-level tests for match-chain input and content/address pairing, and keep `localizedHeads` and route-surface metadata/header assertions unchanged and green.

**Blocked by:** 01 (Add the pure route page facts module)

**Status:** implemented

- [x] `DocumentHead.state`, `.root`, and `.page` take the match chain and derive route facts once per call through the pure module.
- [x] `DocumentHead.page` no longer takes narrowed content and address inputs.
- [x] Localizer resolution, success-only cache, concurrent success sharing, failure logging/fallback/retry, forced non-indexable failure state, and head trigger policy stay unchanged.
- [x] Root and page route head callbacks are match-chain-only and no longer narrow loader data or choose addresses.
- [x] Root response headers keep the existing `DocumentHead` state path, and Localizer failure still suppresses indexing in heads and headers together.
- [x] `localizedHeads`, its caches, and the **Unavailable fallback** **Page head** stay unchanged.
- [x] Old page-content and route-match modules and the old route-match export are deleted; no thin re-exports remain.
- [x] `DocumentHead` service tests use match-chain call shapes and cover not-found, missing content, non-indexable, and indexable page-head branches.
- [x] Type-level tests cover the new match-chain input and content/address pairing.
- [x] `localizedHeads` domain tests and route-surface metadata and header assertions stay unchanged and green.
- [x] Rendered **Page** metadata, **Structured-data graphs**, canonical and **Twin** links, response headers, not-found/unavailable behavior, loaders, **Page read** data, and rendering are behaviorally unchanged.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implementation on 2027-01-01: migrated `DocumentHead`, route heads, imports, and tests to route-page-facts; deleted page-content and route-matches modules and the old route-match export. Verified `npm run type-check`, `npx vp lint`, and `npm test` (62 files, 299 tests).
