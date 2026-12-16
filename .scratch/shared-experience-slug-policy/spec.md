# Share the Experience slug policy with HTML indexing

Status: implemented
Date: 2026-12-16
Scope: Keep Experience route names, public asset namespaces, and Negotiated HTML indexing on one schema-backed slug policy.

## Problem

The Experience codec reserved static routes and legacy redirects, but not the `api` route namespace or `images` public asset namespace. Its public collision test checked root files while ignoring directories. The route-head codec independently accepted any string slug and checked only Unicode well-formedness, so malformed or reserved identities could authorize indexing if they reached a successful match.

## Changes

- Reserve `api` and `images`, and name the home Twin reservation `index` directly instead of deriving it through string replacements.
- Export `ExperienceSlug` and reuse it in the route-head loader-data codec; remove the redundant manual well-formedness check.
- Cover reserved and malformed matching identities in route-state tests, and inspect both files and directories in the public collision test.
- Preserve valid lowercase kebab-case slugs, crawl-policy checks, canonical URLs, fallback heads, and all currently authored output.

## Verification

Run focused tests, `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
