# Make Page head projections pure

Status: implemented
Date: 2026-12-16
Scope: Remove redundant builder-level memoization from document-head construction and keep whole-head reuse in one owner. Published SEO/GEO output is unchanged.

## Problem

`localizedHeads` already caches each complete Page head by loaded content and Page address. The social-card, site-graph, and breadcrumb builders additionally retain hidden mutable memo cells. Those cells only avoid work during cold construction, duplicate the whole-head cache's responsibility, contradict the pure-projection boundary in ADR-0003, and require tests that count property reads instead of checking published output.

The curried builder factories also remain only to support those memo cells. Direct projection functions make their inputs and lack of ambient state explicit.

## Changes

- Make social-card, Page graph, site entity, and breadcrumb construction stateless.
- Replace curried `pageHead` and `pageGraph` builders with direct Localizer-plus-input functions and update their callers.
- Retain `localizedHeads` as the single whole-head cache owner, including address-change invalidation and localized root/fallback reuse.
- Remove tests that exist only to pin builder memoization. Keep cache-identity coverage at the whole-head boundary and replace Experience read counters with assertions that Open Graph and JSON-LD publish the same normalized keywords. Existing cross-surface tests continue to cover the intentionally distinct Social card and page-content images.
- Preserve every canonical URL, indexing directive, social tag, Twin link, and Structured-data graph entity.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, `npm run build`, and `git diff --check` before committing.
