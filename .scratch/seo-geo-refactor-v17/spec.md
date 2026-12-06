# SEO/GEO refactor v17

Status: implemented
Date: 2026-12-06
Scope: Final production and test audit on top of the v11-v16 working tree.

## Objective

Remove the last evidenced redundant work and overlapping test coverage without changing published SEO/GEO contracts or reopening ADR-0001 through ADR-0005.

## Audit

- No remaining production SEO/GEO defect was found. Canonical identity, crawler directives, social cards, JSON-LD connections, English machine documents, response freshness, escaping, and route failure behavior are covered by behavioral tests.
- The accepted indexable-Twin/HTTP-canonical policy remains unchanged, as do the single negotiated HTML URL, no-`hreflang` policy, and noindex Discovery documents.
- The retired byte-freeze fixtures stay retired; focused behavioral contracts are more useful than snapshots of incidental formatting.
- XML 1.0 character filtering remains unnecessary in the sitemap because authored slugs and image names are URL-encoded before serialization, and the image schema rejects lone surrogates.
- No new Effect Service is justified. Existing services own I/O, localization, response recovery, and runtime state; deterministic builders stay pure. No file move would improve the surviving responsibility-based layout.

## Changes

- Static Twin responses now read their Twin path and canonical URL directly from the shared page declarations instead of constructing and translating a complete source projection just to read those two fields.
- Experience identities derive the Twin path from the already encoded page path instead of encoding the same slug twice.
- Made the unavailable-head builder private after folding its direct test into the stronger route-state test. Consolidated duplicate localized not-found/unavailable assertions, removing one redundant test without losing coverage.
- Extended the existing required-data recovery test to education Twins and the existing all-authored-experience test to the complete sitemap image set.
- Merged duplicate test imports and kept the production route, response, metadata, and machine-document bytes unchanged.

## Verification

- Focused changed suites: 4 files / 14 tests passed.
- `npm test -- --run`: 36 files / 173 tests passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run gt:validate`: passed; 99 translatable entries.
- `npm run gt:check`: passed; generated catalogs unchanged.
- `npm run build`: passed. Client assets contain no `RuntimeServer`, `TwinDocuments`, `DiscoveryDocuments`, or `HtmlUnavailableFallback` references.
- `git diff --check`: passed.
