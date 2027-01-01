# 01: Move shared Page head primitives into shared domain

Part of the [unavailable-fallback spec](../spec.md).

**What to build:** Move the shared **Page head** primitives — the head and meta tag types and the identity-meta builder — out of the document-head domain and into shared domain vocabulary, because both the document-head module and the new Unavailable fallback domain need them with the same meaning. Update existing imports and tests without changing any rendered metadata, structured data, headers, or runtime behavior. This prefactor clears the way for the Unavailable fallback domain to own the unavailable **Page head** projection without a feature-level cycle.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The shared **Page head** and meta tag types and the identity-meta builder live in shared domain vocabulary.
- [ ] Document-head modules, the head test helper, and every affected test import the shared primitives with no behavior change.
- [ ] All existing document-head, route-surface, and cross-surface tests stay green.
- [ ] Typecheck, lint, and the full test suite are green.

## Comments
