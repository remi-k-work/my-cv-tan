# SEO/GEO refactor v21

Status: implemented
Date: 2026-12-08
Scope: Focused follow-up audit and Machine-document response optimization.

## Objective

Build on the v20 working tree without churning its established SEO/GEO architecture. Preserve all published metadata, Machine-document bytes and headers, canonical identity, localization, caching, and failure contracts.

## Audit decisions

- Keep the existing Effect Services and pure projections. The audit found no new stateful or effectful responsibility that would benefit from another Service.
- Keep all behavioral tests. Route, cross-surface, failure, freshness, localization, and HTTP suites still own distinct contracts; deleting them would reduce protection rather than boilerplate in production code.
- Keep TanStack Start's localized `as unknown as` head adapter. Router core types and renders native `script:ld+json`, but Start's route `head()` option still types `meta` as rendered React meta props. Removing the adapter failed type-checking, so only its comment was corrected.
- Add no same-URL `hreflang`, synthetic sitemap `lastmod`, registry, cache, or Service for deterministic builders.

## Changes

- Cacheable Machine-document responses now read the original response body once into bytes, hash those bytes for the strong ETag, and reuse the same bytes for a 200 response. This removes the previous `Response.clone()` and second body branch while preserving exact response bytes.
- Simplified the GET/HEAD method guard without changing conditional-request behavior.
- Clarified why the TanStack Start head compatibility adapter remains necessary.

## Verification

- Focused Machine-document suites: 3 files / 11 tests passed.
- `npm test -- --run`: 40 files / 185 tests passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run build`: passed.
- `npm run gt:check`: generated catalogs unchanged.
- `git diff --check`: passed.
- No test files removed, no deployment or commit performed.
