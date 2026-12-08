# SEO/GEO refactor v23

Status: implemented
Date: 2026-12-08
Scope: Independent audit of the v22 working tree, published surfaces, Service ownership, and test duplication.

## Objective

Preserve the established SEO/GEO contracts while removing only demonstrated abstraction and test duplication. Build on the existing uncommitted work without resetting it or claiming its earlier moves and deletions as new work.

## Audit decisions

- Keep ADR-0001 through ADR-0006 and the negotiated single-URL canonical policy. Distinct localized URLs do not exist, so same-URL `hreflang` and sitemap language alternates would be incorrect.
- Keep the Content Signals robots.txt directive, date-free `EmployeeRole`, explicit HEAD handling, strong ETags, English-only Machine documents, and request-identity-based HTML outage tracking. Live responses and source-level review did not substantiate proposed changes to these contracts.
- Add no `speakable`, synthetic sitemap or employment dates, `Crawl-Delay`, `Host`, localized `?lang=` URLs, document registry, or Services for deterministic builders.
- Keep pure URL, head, JSON-LD, Markdown, crawl-policy, sitemap, and AI-index projections pure. Effect remains at I/O, cache, request-state, and runtime seams.
- `Translations` failed the deletion test: `DocumentHead` was its only production consumer. Its dictionary resolution moved beside the existing GT loading helpers, and its finite-language `Cache` moved inside `DocumentHead` without changing that Service's interface.
- Remove the translator cache-identity test and duplicate required-data 503 unit test. Localized head/route suites own translation behavior, while the full HTML fallback integration test owns the complete 503 response and head contract. Keep the ordinary-404 unit test and all distinct route, HTTP, freshness, localization, escaping, and cross-surface coverage.

## Changes

- Deleted `features/document-head/services/translations.ts` and its standalone Context Service/Layer.
- Added `resolveLocalizer` to `lib/gt-translations.ts`, preserving explicit language input, GT dictionary resolution, and source-language fallback.
- Moved per-language Effect `Cache` ownership into `DocumentHead`; root and page head interfaces and runtime registration are unchanged.
- Simplified test translation initialization to use the same one-shot resolver without providing a separate Service.
- Removed two implementation-level tests whose behavior remains covered at stronger seams.
- Updated ADR-0003's Service enumeration without changing its services/projections decision.
- Audited live `robots.txt`, `llms.txt`, `sitemap.xml`, HTML metadata/JSON-LD, and HTTP headers; published output matches the accepted contracts.

## Verification

- Baseline: 40 test files / 185 tests, type checking, and `git diff --check` passed.
- Final: 40 test files / 183 tests passed.
- `npx vp fmt`: passed; 238 files checked.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run gt:validate`: passed; 103 translatable entries.
- `npm run gt:check`: generated catalogs unchanged.
- `npm run build`: client and server production builds passed.
- Client JavaScript contains no `RuntimeServer`, `TwinDocuments`, `DiscoveryDocuments`, or `HtmlUnavailableFallback` references.
- `git diff --check`: passed.
- No deployment or commit performed.
