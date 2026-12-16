# Share the crawl policy with structured-data collections

Status: implemented
Date: 2026-12-16
Scope: Make overview JSON-LD and Discovery documents advertise Experience addresses under the same Crawl policy, without changing output for currently authored content.

## Problem

The Discovery catalog rejects disallowed HTML and Twin addresses, but overview JSON-LD projects every loaded Experience into its collections. The invariant therefore depends on the Experience slug schema rather than the policy that robots.txt publishes.

## Changes

- Move the complete Crawl policy module and its focused tests to `src/domain/`, where both Document head and Discovery can consume it without a cross-feature dependency.
- Keep robots.txt rendering, content signals, path normalization, and address checks together in that module.
- Project overview collections in one pass: derive each Experience address once, reject disallowed addresses before localized content projection, and partition accepted Employment and Portfolio project nodes directly.
- Prove through the public page-graph and catalog interfaces that both surfaces advertise the same accepted canonical URLs and that rejected content is not projected.
- Preserve canonical URLs, translations, collection ordering, valid published JSON-LD, and all Machine document behavior.

## Verification

Run focused tests, `npm run lint`, `npm run type-check`, `npm test -- --run`, `npm run build`, and `git diff --check` before committing.
