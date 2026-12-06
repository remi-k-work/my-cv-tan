# SEO/GEO refactor v11

Status: implemented
Date: 2026-12-06
Scope: SEO/GEO services and projections, their direct data/HTTP dependencies, route wiring, and contract tests.

## Objective

Reduce implementation and test boilerplate without changing the published SEO/GEO contracts. Preserve ADR-0001 through ADR-0005: one negotiated canonical per page, English machine documents, Effect services at effectful boundaries, pure projections elsewhere, and separate Twin and Discovery services.

This pass supersedes v9 Q4/Q11 and v10 decision 9 where they required the permanent semantic-freeze snapshots. Exact-output snapshots duplicated complete projections without naming the behavior that mattered, made intentional copy changes expensive, and overlapped the behavioral suite. They are replaced by focused contracts, not by a requirement that incidental bytes never change.

## Decisions

1. Keep the six existing services. Do not add a registry, source projector, responder, or cross-family lifecycle abstraction.
2. Store request-lazy `Data` reads as Effects rather than methods taking a locale override. Server loaders and RPC handlers expose the same fields.
3. Keep deterministic head, JSON-LD, Markdown, sitemap, robots, and AI-index builders pure. Use Effect modules for composition and plain TypeScript for direct reads.
4. Consolidate isomorphic head execution in `run-head.ts`. The production client build must not contain the server runtime or machine-document services.
5. Name static Twin effects directly (`home`, `education`, `contact`) instead of exposing a path-keyed record that duplicates route knowledge.
6. Distinguish the AI index in the machine-document model so its no-self-link policy does not depend on comparing URLs.
7. Test behavior at its owner: HTTP envelopes in `http.test.ts`, service recovery/freshness in service tests, public bindings in route tests, and identity/localization in cross-surface tests.
8. Retire the 27 semantic-freeze fixtures and the source-text translator scan. English-only behavior is enforced by explicit source projections and behavioral tests, not filesystem/regex inspection.
9. Delete `page-title.test.ts`; the route-surface suite owns the stronger H1/eyebrow contract.
10. Make no unsupported ranking or AI-citation claims. URLs, crawler permissions, language negotiation, and published metadata remain unchanged.

## Changes

- Simplified `Data`, server loaders, RPC handlers, `DocumentHead`, static Twin access, sitemap image assembly, route error heads, and small pure helpers.
- Removed `run-head.server.ts`, the static Twin path registry shape, locale-override plumbing, and single-use helpers.
- Centralized complete machine-response envelope assertions while retaining route-specific location, body, status, and canonical-link checks.
- Folded shared unavailable-document recovery into `lib/http.ts` and derived loader input effects from `Data` so their shapes cannot drift.
- Added focused social-card, shared JSON-LD identity, and HTML-unavailable-fallback coverage.
- Added a real TanStack `HeadContent` merge test and restored the HTML-head-to-served-Twin contract without restoring snapshots.
- Discovery route tests now exercise all three real route bindings and every authored experience in sitemap/AI-index output.
- HTML route tests retain loader-to-JSON-LD wiring and visible-H1 contracts.

## Surviving owners for retired snapshots

- Heads and social cards: `document-head/domain/__tests__`, `routes/__tests__/-surfaces.test.ts`, and `features/__tests__/machine-readable-identity.test.ts`.
- JSON-LD: `jsonld/domain/__tests__` plus route and cross-surface identity tests.
- Twins and AI index: `markdown/domain/__tests__`, `discovery/domain/__tests__/ai-index.test.ts`, and localization tests.
- Sitemap and robots: `discovery/domain/__tests__/sitemap.test.ts` and `discovery/services/__tests__/discovery-routes.test.ts`.
- Status, headers, caching, language, and discovery links: `lib/__tests__/http.test.ts` and route-specific failure tests.
- Unavailable and not-found behavior: service recovery tests, `html-unavailable-fallback.test.ts`, `route-head.test.ts`, and HTML route tests.

## Verification

- `npm test -- --run`: 37 files / 179 tests passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run gt:validate`: passed; 99 translatable entries.
- `npm run gt:check`: passed; generated catalogs unchanged.
- `npm run build`: passed. Client assets contain no `RuntimeServer`, `TwinDocuments`, `DiscoveryDocuments`, or `HtmlUnavailableFallback` references.
- `git diff --check`: passed.

## Issues

- `issues/01-simplify-service-boundaries.md` — resolved
- `issues/02-focus-contract-tests.md` — resolved
- `issues/03-verify-and-record-results.md` — resolved
