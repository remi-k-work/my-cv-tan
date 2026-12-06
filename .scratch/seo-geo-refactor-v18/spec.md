# SEO/GEO refactor v18

Status: implemented
Date: 2026-12-06
Scope: Behavior-preserving ownership cleanup, evidenced asset deduplication, and focused test pruning.

## Objective

Improve the clarity of the existing search and generative-engine publishing implementation without changing its published contracts or reopening ADR-0001 through ADR-0005.

## Decisions

- GEO means generative-engine optimization: machine discovery, consistent Page identity, and citation through Discovery documents, Twins, and Structured-data graphs. Code and design documents prefer the concrete Surface or projection name.
- Preserve negotiated HTML, English-only Machine documents, canonical URLs, response headers, metadata, JSON-LD, redirects, and failure behavior.
- Keep Effect at effectful composition boundaries. Do not add services, caches, or memoization to pure projections without evidence of a concrete benefit.
- Limit file moves to clear ownership improvements; do not fragment central identity declarations or intentional TanStack route boilerplate.
- Prune tests only where another suite owns the same contract at the appropriate level. Keep cross-surface, route integration, failure, localization, HTTP, and bundle-boundary coverage.
- Add no manifest, sitemap lastmod, prerendering, or other new publishing feature.
- Consolidate the byte-identical portrait assets on the stable public metadata URL.
- Replace Leaflet's implicit public-root marker fallback with explicit packaged asset imports, then remove the redundant public PNG copies.

## Implementation issues

1. Separate RFC 8288 serialization and shared Crawl policy from their current mixed-responsibility modules.
2. Deduplicate the portrait and explicitly own Leaflet marker assets.
3. Audit Effect boundaries, pure projections, and test ownership; remove only evidenced redundancy.
4. Run the complete verification suite and inspect production assets and bundle boundaries.

## Changes

- Added the agreed Generative-engine optimization definition to `GLOSSARY.md`; no ADR changed.
- Moved `LinkTag` and RFC 8288 escaping/serialization into `src/domain/link-header.ts`, leaving published link declarations in `links.ts` and HTTP envelope consumption in `lib/http.ts`, with one-way module dependencies.
- Moved the shared API disallow prefix and crawlability predicate into `discovery/domain/crawl-policy.ts`. Aligned serializer, link declaration, Crawl policy, and sitemap integration tests with their owners.
- Added `AVATAR_PATH` as the single relative portrait path for the contact card and absolute metadata URL, and reused `AVATAR` dimensions in the rendered image. Deleted the byte-identical bundled avatar copy.
- Explicitly configured Leaflet's default marker with package-owned icon, retina icon, and shadow imports. Deleted two dead layer-control images and three formerly implicit public marker fallbacks while preserving reserved-slug cases.
- Audited Effect boundaries and overlapping tests. Added no service, cache, or memoization layer; pure projections remain pure. Found no test whose contract was safely redundant, and merged one duplicate test import.
- Preserved published metadata, canonical URLs, machine-document bytes and headers, localized HTML behavior, and all accepted architectural decisions.

## Verification

- `npx vp fmt`: passed; 233 files checked.
- `npm test -- --run`: 38 files / 174 tests passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run gt:validate`: passed; 99 translatable entries.
- `npm run gt:check`: passed; generated catalogs unchanged.
- `npm run build`: client and server production builds passed.
- Production artifact assertions passed: one stable public avatar and no duplicate hashed avatar; all three package-owned Leaflet marker assets bundled; all five removed public PNGs absent; client JavaScript contains no `RuntimeServer`, `TwinDocuments`, `DiscoveryDocuments`, or `HtmlUnavailableFallback` references.
- `git diff --check`: passed.
- No deployment performed.
