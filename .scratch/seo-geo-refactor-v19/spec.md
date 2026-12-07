# SEO/GEO refactor v19

Status: implemented
Date: 2026-12-07
Scope: Evidence-gated SEO/GEO audit, unsupported-header removal, locale drift protection, and deployment-host hygiene.

## Objective

Remove only evidenced redundancy and close two small configuration risks while preserving the published SEO/GEO contracts and ADR-0001 through ADR-0005. Do not manufacture production refactoring where existing modules already own their responsibilities clearly.

## Audit findings

- GT's Document-head and React-rendering APIs already read the same dictionary cache. Their different access shapes are required by non-React and React contexts; merging them would reimplement GT behavior or contradict ADR-0003.
- GT's JSON-only configuration cannot replace the typed `SiteLanguage` declarations without widening their types. The remaining risk is configuration drift, which a focused test can prevent.
- The Content Signals Policy defines a robots.txt directive, not an HTTP response-header contract. Cloudflare Markdown for Agents supplies the same all-permissive default when the HTTP header is absent.
- Live header checks found the production custom domain indexable, Version and staging alias responses `noindex`, and the ordinary production `workers.dev` hostname indexable. Canonical URLs already consolidate that duplicate hostname on the custom domain.
- Existing Effect Services, pure projections, route adapters, Machine-document lifecycles, response ETag handling, sitemap images, Structured-data graphs, and behavioral tests have no remaining evidenced redundancy that justifies restructuring or deletion.

## Decisions

- Preserve negotiated HTML, English-only Machine documents, Canonical URLs, metadata, Structured-data graphs, response status/caching behavior, and failure handling except for removing the unsupported `Content-Signal` HTTP response header.
- Retain the robots.txt `Content-Signal:` directive and AI-index policy prose. Remove only the HTTP response header from HTML and Machine-document envelopes.
- Add one test proving that `gt.config.json` and `SITE_LANGUAGES` declare the same locale set. Do not introduce configuration code generation or import JSON into the typed domain model.
- Keep `npm run upload` and its aliased Version workflow. Cloudflare currently applies `X-Robots-Tag: noindex` to its Version and staging responses.
- Set `workers_dev: false` to remove the ordinary production `workers.dev` hostname on the next deployment. Keep `preview_urls: true` so upload previews and staging remain available. The dashboard-managed production custom domain is untouched.
- Add no Services, registries, caches, file moves, or speculative publishing features. Delete no tests.
- Make no glossary or ADR changes.

## Changes

- Removed `Content-Signal` from the shared HTTP response headers and aligned the HTML and Machine-document envelope tests with its absence.
- Added the GT/SiteLanguage locale-set drift test to the existing translation test suite.
- Added explicit Wrangler settings for the ordinary `workers.dev` hostname and preview URLs.
- Moved the Content Signals declaration into the discovery feature after the standards review confirmed that HTTP removal had left it with discovery-only consumers.
- Kept the existing deployment scripts and all SEO/GEO Service and projection boundaries unchanged.

## Verification

- Baseline before edits: 37 test files / 177 tests, type-check, and lint passed.
- Focused changed suites: 3 files / 14 tests passed.
- Post-review discovery suites: 2 files / 7 tests passed.
- `npx vp fmt`: passed; 235 files checked.
- `npm test -- --run`: 37 files / 178 tests passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run gt:validate`: passed; 99 translatable entries.
- `npm run gt:check`: passed; generated catalogs unchanged.
- `npm run build`: client and server production builds passed.
- Production artifact assertions passed: generated Wrangler configuration contains `workers_dev: false` and `preview_urls: true`; client JavaScript contains no `RuntimeServer`, `TwinDocuments`, `DiscoveryDocuments`, or `HtmlUnavailableFallback` references.
- Source inspection confirms that Content Signals remain in robots.txt and AI-index output and are absent from HTTP envelope construction.
- `git diff --check`: passed.
- No deployment, remote configuration change, or commit performed.

## Deployment note

No deployment or remote configuration change is part of this implementation. `workers_dev: false` takes effect on the next `npm run deploy`; until then, the ordinary `workers.dev` hostname remains reachable. Version uploads and the staging alias retain their existing workflow and platform-level `noindex` behavior.
