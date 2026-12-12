# Share the Experience primary image in structured data

Status: implemented
Date: 2026-12-12
Scope: Experience page JSON-LD image entities and their cross-surface identity checks.

## Problem

Portfolio project graphs embedded the same primary screenshot object in both the `WebPage` and `SoftwareSourceCode` nodes. This duplicated its URL, dimensions, and localized caption in every response and left the two relationships without a shared entity identity.

## Changes

- Publish one top-level `ImageObject` with a stable page-owned `@id`.
- Point `WebPage.primaryImageOfPage` and the portfolio project's `image` at that entity by reference.
- Keep employment page images connected through the same webpage reference.
- Resolve the image reference in the cross-surface test so its URL and localized caption remain pinned to the Experience projection and social metadata.
- Add focused graph coverage for the shared page/creative-work reference and single image entity.

The graph builders remain pure projections; no Effect service or runtime dependency is needed. Canonical URLs, social-card images, metadata, and visible page content are unchanged.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
