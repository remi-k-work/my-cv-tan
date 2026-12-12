# Connect collection-page structured data

Status: implemented
Date: 2026-12-12
Scope: Structured-data graphs for overview and education pages.

## Problem

The education graph named the site author as the page's `mainEntity` even when the page listed schools, leaving those schools disconnected from the `CollectionPage`. Overview collection construction also wrapped each non-empty result in `Result` only for `Array.filterMap` to unwrap it immediately.

## Changes

- Publish school references as the education page's main entities and omit `mainEntity` when no schools exist.
- Reuse identified-entity references for collection membership and alumni relationships.
- Build non-empty experience collections directly with `Array.flatMap` and `Array.match`.
- Test populated overview page references, empty graph fields, and education page/school/person connectivity.

The graph builders remain pure projections; no Effect service or runtime dependency is needed.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
