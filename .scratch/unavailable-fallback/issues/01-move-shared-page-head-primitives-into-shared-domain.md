# 01: Move shared Page head primitives into shared domain

Part of the [unavailable-fallback spec](../spec.md).

**What to build:** Move the shared **Page head** primitives — the head and meta tag types and the identity-meta builder — out of the document-head domain and into shared domain vocabulary, because both the document-head module and the new Unavailable fallback domain need them with the same meaning. Update existing imports and tests without changing any rendered metadata, structured data, headers, or runtime behavior. This prefactor clears the way for the Unavailable fallback domain to own the unavailable **Page head** projection without a feature-level cycle.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] The shared **Page head** and meta tag types and the identity-meta builder live in shared domain vocabulary.
- [x] Document-head modules, the head test helper, and every affected test import the shared primitives with no behavior change.
- [x] All existing document-head, route-surface, and cross-surface tests stay green.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implementation on 2027-01-01: moved `PageHead`, `MetaTag`, and `identityMeta` into `src/domain/page-head.ts` and the `JsonLdObject` type they depend on into `src/domain/json-ld.ts`; updated document-head modules, the head test helper, and the route-surface test to import the shared primitives, with no behavior change. Verified `npm run type-check`, `npm run lint`, and `npx vp test run` (57 files, 271 tests).
