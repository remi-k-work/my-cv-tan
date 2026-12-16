# Gate Experience HTML indexing with the shared Crawl policy

Status: implemented
Date: 2026-12-16
Scope: Make Negotiated HTML indexing agree with robots.txt, Discovery documents, Twins, and Structured-data graphs without changing output for currently authored content.

## Problem

Discovery and overview graphs reject Experience addresses outside the shared Crawl policy, but `routeMatchState` authorizes any well-formed Experience slug whose loaded and requested identities agree. A disallowed address can therefore publish indexable HTML metadata and an Experience Twin link even though its Twin is unavailable and Discovery excludes it.

## Changes

- Require the loaded Experience Page address to pass `isCrawlableAddress` before authorizing HTML indexing.
- Reuse the existing fail-closed head and response-header paths; add no new fallback, service, or publication abstraction.
- Cover encoded and normalized disallowed slugs in the focused route-state tests.
- Prove through the route head and root headers that a matching disallowed Experience publishes only its canonical URL and `noindex, follow`, without structured data or stale Experience content.
- Preserve all valid localized Page heads, canonical URLs, and Machine document behavior.

## Verification

Run focused tests, `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
