# SEO/GEO refactor v29

Status: implemented
Date: 2026-12-08
Scope: Final ownership and adapter cleanup on top of the uncommitted v24–v28 work.

## Objective

Preserve ADR-0001 through ADR-0006 and every published SEO/GEO contract while removing the remaining test-only exports and repeated adapter plumbing. Build on the existing working tree without resetting or claiming its earlier cleanup as new work.

## Audit decisions

- Keep separate Twin and Discovery family services, pure deterministic projections, negotiated single-URL canonicals, English-only Machine documents, and the current cache/failure policy.
- Keep route, cross-surface, HTTP-envelope, localization, escaping, and failure coverage. No route registry, consolidated document service, deterministic-builder service, or new metadata surface is warranted.
- Add no same-URL `hreflang`, synthetic sitemap dates, HTTP Content Signals, or speculative JSON-LD properties.
- No file moves are warranted. Existing modules already map to their domain responsibilities.

## Changes

- Moved the page-only JSON-LD breadcrumb and Person-edge builders beside their sole production consumer in `page-graphs.ts`, making both private instead of exporting them from the shared structured-data module.
- Removed the synthetic Person-edge unit test and asserted the real education graph's shared Person identity and alumni relation instead.
- Moved TanStack head-type adaptation into the isomorphic runtime adapter so root and page callers no longer repeat the cast pipeline.
- Made Twin and Discovery service tests consume their production Layers rather than reconstructing `Layer.effect` manually.
- Retained the existing canonical-to-Twin path derivation after confirming that routing it through the slug codec again would duplicate encoding work.

## Verification

- Baseline before this pass: 40 test files / 180 tests passed; type checking and lint passed.
- Focused head, graph, route, Experience, Twin, and Discovery suites: 6 files / 33 tests passed.
- Final: 40 test files / 179 tests passed after replacing one test-only helper test with a real graph assertion.
- Formatting, type checking, lint, and `git diff --check` passed.
- `npm run gt:validate` passed; 103 translatable entries. `npm run gt:check` generated catalogs unchanged.
- Client and server production builds passed. Client JavaScript contains no `RuntimeServer`, `TwinDocuments`, `DiscoveryDocuments`, or `HtmlUnavailableFallback` references.
- No deployment or commit performed.
