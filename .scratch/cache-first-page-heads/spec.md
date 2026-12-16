# Check the page-head cache before allocating

Status: implemented
Date: 2026-12-16
Scope: Remove avoidable request-local allocation and one redundant wrapper from localized Page head construction. Published SEO/GEO output is unchanged.

## Problem

`localizedHeads` delegates every indexable Page head through an `indexable` wrapper. Its caller spreads the loaded Page content and route-owned Page address into a new object before the wrapper checks the content-keyed cache. Cache hits therefore still allocate and copy the complete loader-state object, even though the cached head is returned immediately. The wrapper adds a second function boundary without owning a separate decision.

The cache itself remains useful: shared Source datasets and fixed Static page addresses let localized graphs and metadata be reused across requests. The route-owned content/address pairing and match-chain indexability guard are also deliberate safety boundaries, not candidates for cast-based simplification.

## Changes

- Fold the private `indexable` wrapper into the route projection.
- Select the weak content key and check the cached canonical and Twin URLs before spreading the Page content and address.
- Allocate the paired `PageHeadInput` and replacement cache entry only on a miss.
- Retain content-keyed reuse, address-change invalidation, localized root/fallback caching, canonical identity, indexing rules, and all published metadata and JSON-LD.
- Extend the focused cache test to assert same-address object reuse as well as replacement when the address changes.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
