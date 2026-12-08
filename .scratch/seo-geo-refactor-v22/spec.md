# SEO/GEO refactor v22

Status: implemented
Date: 2026-12-08
Scope: Final evidence-gated audit of the v21 working tree, Effect idioms, and test ownership.

## Objective

Preserve every published SEO/GEO contract while removing only demonstrated duplication or unclear ownership. Build on the existing uncommitted v20/v21 work without resetting or claiming it as new work.

## Audit decisions

- Keep ADR-0001 through ADR-0006 and the established Service boundaries. `Data`, `Translations`, `DocumentHead`, `HtmlUnavailableFallback`, `TwinDocuments`, and `DiscoveryDocuments` own real I/O, state, or runtime behavior. Pure URL, head, JSON-LD, Markdown, crawl-policy, sitemap, and AI-index projections stay pure.
- Keep negotiated single-URL canonicals, English-only Machine documents, social cards, JSON-LD identity, robots policy, cache/failure behavior, ETags, and HEAD handling unchanged.
- Add no same-URL `hreflang`, synthetic sitemap `lastmod`, crawler delay, document registry, Markdown dependency, mutable cache outside Effect, or Service for deterministic builders.
- Keep all behavioral tests. The small Twin recovery suite owns static and experience 503 behavior; route, freshness, localization, Markdown escaping, HTTP, and cross-surface suites protect distinct contracts. Consolidating or deleting them would not remove production boilerplate and would weaken coverage.
- Keep `Array.map` plus `Array.getSomes` for optional JSON-LD and Twin values. Effect 4.2's `Array.filterMap` accepts `Result`, not `Option`; adding conversions would be less clear. A focused test and type-check attempt rejected that experiment, which was fully reverted.
- Keep the shared discovery `CONTENT_SIGNAL` constant and translated social-image alternative text. Both have real cross-module or localization responsibilities.

## Changes

- Reused one Effect `HashSet` slug projection in localized Experience integrity checks, removing duplicate set construction while preserving canonical URL validation.
- Typed the sitemap URL-element projection directly as `SitemapEntry` rather than deriving its type through `(typeof entries)[number]`.

## Verification

- Baseline: 40 test files / 185 tests and type checking passed.
- Focused regression suites after the final edits: 6 files / 38 tests passed.
- `npx vp fmt`: passed; 239 files checked.
- `npm test -- --run`: 40 files / 185 tests passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run gt:validate`: passed; 103 translatable entries.
- `npm run gt:check`: generated catalogs unchanged.
- `npm run build`: client and server production builds passed.
- `git diff --check`: passed.
- No tests removed, no deployment or commit performed.
