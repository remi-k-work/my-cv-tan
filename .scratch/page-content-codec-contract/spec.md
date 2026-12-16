# Keep Page content and its indexing codec in sync

Status: implemented
Date: 2026-12-16
Scope: Protect fail-closed Page indexing from silent loader/codec drift without deepening runtime validation or changing published heads.

## Problem

`PageContent` gives the head builders rich static content types, while `routeMatchState` deliberately uses a shallow Effect Schema to authorize indexing. The route head seam already checks real loader output against `PageContent`, but nothing checks that every `PageContent` arm remains accepted by the runtime codec. Renaming a required loader field could therefore turn otherwise valid pages `noindex` without a compile-time failure.

## Changes

- Name the Page loader-data Schema and export its decoded type.
- Add compile-time assertions for each rich `PageContent` arm against that decoded type; retain the shallow runtime boundary.
- Use actual education and contact loader results in route-surface integration checks instead of repeating their payload shapes in test literals.
- Remove service-test language assertions already owned by the focused route-state suite.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
