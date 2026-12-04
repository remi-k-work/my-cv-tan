# SEO/GEO refactor v7

Status: in progress
Scope: final model-alignment and test-cull pass over the current uncommitted SEO/GEO implementation.

## Objective

Remove unreachable projection states and low-value test machinery while preserving every published document and all ADR-0001 through ADR-0005 boundaries.

## Changes

- Restore the sitemap builder import required by the localization-enforcement suite.
- Make the schema-required Experience screenshot explicit as `ImageFacts`, removing the unreachable `Option.none()` fallback from Page heads, Structured-data graphs, Twins, sitemaps, and their fixtures.
- Fold the single-use `ExperienceIdentity` UI wrapper into `ExperienceHeader`, eliminating a name that collided with the Page-identity vocabulary.
- Move the Experience-only description budget out of the shared domain constants.
- Delete the simulated TanStack head-merge suite; retain route-level fallback tests and cross-surface identity tests, which own the application contracts without reimplementing framework internals.
- Remove assertions whose only fixture was the unreachable missing-screenshot state or whose behavior has a stronger owner.

## Audit decisions

- Keep `DocumentHead`, `TwinDocuments`, and `DiscoveryDocuments`: ADR-0003 and ADR-0005 explicitly accept these service boundaries.
- Keep pure builders pure. No new service, registry, cache, or Effect wrapper is warranted for synchronous projections.
- Keep the root-plus-leaf indexability rule, localized Negotiated HTML descriptions, and English Source projections for Machine documents.
- Keep Markdown/YAML/XML escaping and adversarial URL tests; those exercise security and serialization properties with fixtures where the property matters.

## Verification

Pending: type-check, lint, full tests, translation check, production build, and diff checks.
