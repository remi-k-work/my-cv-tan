# Keep localized head memoization at the service boundary

Status: implemented
Date: 2026-12-14
Scope: Align document-head state with ADR-0003 and remove duplicate Experience reference projection. Published SEO/GEO output is unchanged.

## Problem

`localizedHeads` owns WeakMap-backed page caches and mutable localized fallback/root memoization, but lives in `domain/route-head.ts`. The document-head domain otherwise contains pure projections, and ADR-0003 assigns stateful/runtime-dependent head orchestration to `DocumentHead`. Separately, `experienceListing` repeats the title and address reads already owned by `experiencePageReference`.

## Solution

- Move the stateful localized head projection and its focused suite to `services/localized-heads.ts` and `services/__tests__/localized-heads.test.ts`; retain the existing root, unavailable, and content-keyed page caches without changing their eviction or address checks.
- Update runtime and cross-surface imports to name the service-owned projection directly.
- Build an Experience listing from `experiencePageReference`, then add its list-specific summary. The head, overview JSON-LD, home Twin, sitemap, and AI index therefore share one title/address projection.
- Add no Effect service or runtime to pure builders. `DocumentHead` remains the Context.Service; the moved module is its stateful implementation helper.

## Testing

The existing localized-head suite moves unchanged with the implementation, preserving cache-identity, request-specific canonical, localization, and fail-closed indexing assertions. Existing Experience projection and cross-surface suites pin listing summaries and published identity. Run lint, typecheck, all tests, and `git diff --check`.
