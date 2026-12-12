# Keep experience head identity consistent

Status: implemented
Date: 2026-12-12
Scope: Experience route indexability and unavailable document heads.

## Problem

A successful experience match could pair the requested route address with stale loader content for another experience. The resulting head was indexable and combined the requested canonical with an unrelated title, description, social image, and structured-data graph. The HTTP robots header also remained indexable because it only checked route status.

## Changes

- Treat an experience match as indexable only when its loaded experience slug and requested slug resolve to the same page address.
- Share that guard between the HTML head and HTTP robots directive through the existing match-chain policy.
- Replace the stale-content success assertion with coverage for the requested canonical, noindex directives, unavailable metadata, and removal of stale structured data.

The existing `DocumentHead` service remains the only Effect service boundary; the new check is pure route-domain logic.

## Verification

Run `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
