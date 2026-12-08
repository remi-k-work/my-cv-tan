# SEO/GEO refactor v20

Status: implemented
Date: 2026-12-08
Scope: Domain-aligned file ownership, single-consumer module consolidation, and final contract audit.

## Objective

Reduce structural boilerplate and clarify ownership without weakening the negotiated HTML, English-only Machine document, canonical identity, crawler, caching, localization, or failure contracts established by ADR-0001 through ADR-0006.

## Audit decisions

- Keep the existing Effect Services. `Translations` retains its lazy per-language `Cache`; loading both languages eagerly or replacing pure builders with Services would add work or indirection without a concrete benefit.
- Add no same-URL `hreflang`, synthetic sitemap `lastmod`, source-data registry, responder registry, or Services for deterministic URL, crawl-policy, Markdown, head, or JSON-LD projections.
- Keep behavioral tests that own distinct contracts. In particular, fresh-response and required-data recovery tests remain because reused `Response` bodies and stale source reads are real regression risks. No further test file was safely redundant after the earlier pruning passes.
- Preserve the separate Twin and Discovery family Services and all TanStack route declarations.

## Changes

- Renamed `features/markdown` to `features/twins`, matching the glossary and distinguishing the published Twin responsibility from its internal Markdown formatting toolkit.
- Moved `Translations` beside its only consumer, `DocumentHead`, and moved the Machine-document route adapter into `lib/http` beside the response envelope and header policy.
- Folded the single-consumer identity/unavailable-head modules into `route-head.ts`, and the JSON-LD node builders into `structured-data.ts`.
- Renamed the Page-head builder module and test to `page-heads` to reflect its home, education, contact, and experience builders.
- Added the localized experience image alternative text as the JSON-LD primary image caption, aligning the Structured-data graph with the social card and Twin image facts.
- Reused the already encoded Experience page path for its Twin path instead of encoding the slug a second time.
- Updated ADR-0003's projection paths and retained the fresh-response/source-read assertions while removing no unique failure, route, localization, HTTP, or cross-surface coverage.

## Verification

- `npx vp fmt`: passed; 239 files checked.
- `npm test -- --run`: 40 files / 185 tests passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run gt:validate`: passed; 103 translatable entries.
- `npm run gt:check`: passed; generated catalogs unchanged.
- `npm run build`: client and server production builds passed.
- Client JavaScript contains no `RuntimeServer`, `TwinDocuments`, `DiscoveryDocuments`, or `HtmlUnavailableFallback` references.
- `git diff --check`: passed.
- No deployment or commit performed.
