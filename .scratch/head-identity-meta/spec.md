# Share the head identity meta and drop dead published facts

Status: implemented
Date: 2026-12-11
Scope: Publish the three identity meta tags from one builder used by the root, fallback and indexable heads; name the robots-directive type once; delete dead published data and privates that carry no caller. Published output is unchanged.

## Problem Statement

Every **Page head** and the **Root head** publish the same three identity tags — `title`, `description`, `robots` — but build them in two places: `page-head.ts` inlines the trio with `INDEXABLE_ROBOTS`, and `route-head.ts` owns a private `identityMeta` that repeats the same three objects with `NOINDEX_FOLLOW`. Only the robots directive differs, so the tag shape can drift between the root/fallback heads and the success head.

The robots-directive union `typeof INDEXABLE_ROBOTS | typeof NOINDEX_FOLLOW` is written inline in `headers.ts`, so the directive type has no name the heads can share.

Two published-fact modules carry dead API:

- Each `DOWNLOADABLE_DOCUMENT` repeats its map key in a `key` property no Surface reads; the map key is already the stable name every Surface resolves the document through.
- `PageAddressFor` is exported but only referenced by `PlacedPageContent` in the same module.

## Solution

- Export `identityMeta(title, description, robots)` from `page-head.ts`; `pageHead` and `route-head.ts` both call it. The root and unavailable heads pass `NOINDEX_FOLLOW`, the success head passes `INDEXABLE_ROBOTS`.
- Export `RobotsDirective` from `domain/indexing.ts` and use it as the directive type in `identityMeta` and `negotiatedHtmlHeaders`.
- Delete the redundant `key` property from every `DOWNLOADABLE_DOCUMENTS_BY_KEY` entry and fix its comment.
- Un-export `PageAddressFor`.

All published metadata, links, JSON-LD, URLs, statuses, headers, Twins, sitemap, and AI index stay byte-for-byte the same; the fixtures and assertions are untouched.

## Implementation Decisions

- `identityMeta` lives in `page-head.ts` beside `MetaTag`, the type it returns. `route-head.ts` already imports from that module, so no new edge appears.
- `RobotsDirective` is a type-only export; `headers.ts` and `page-head.ts` import it as a type, and `headers.ts` keeps importing `NOINDEX_FOLLOW` for `NOINDEX_HEADERS`.
- The deleted `key` carried no reader (`cvPdfHref`, `certificates.tsx`, `entries.ts`, and `static-twins.ts` all read the map property or `path`/`label`). The comment now says the map key is the stable name.
- `PageAddressFor` stays in `page-content.ts` as a private helper; `PlacedPageContent` is its only reader.
- No ADR and no glossary term: no domain concept changes. Cite ADR-0004 for the locality of the shared builder.

## Testing Decisions

A behavior-preserving change is pinned by the existing suites; no test file and no case is added or removed.

- `route-head.test.ts` pins the root and fallback identity tags (`title`, `description`, `robots`) after the fold.
- `-surfaces.test.ts` pins the merged document head, including the single indexable `robots` tag.
- `machine-documents.test.ts` and `discovery-coverage.test.ts` keep the published download list pinned.

## Verification

`npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`, `npm run gt:check`, and `git diff --check`.
