# Keep Discovery document caching inside its lifecycle

Status: implemented
Date: 2026-12-12
Scope: Simplify `DiscoveryDocuments` so each data-backed document owns its read-build-cache-respond-recover lifecycle in one place. Preserve every published body, response header, ETag, route, and service member.

## Problem Statement

The discovery service has one `document` lifecycle helper, but its callers must pre-build and cache a `MachineDocumentText` before invoking it. That splits one operation across separate body and response variables and leaks the cached-text implementation type into the service. The lifecycle helper should accept the document's string body directly and own caching as well as response construction and recovery.

The existing tests prove successful bodies and ETags are reused, but they do not directly prove that `robots.txt` is independent of portfolio data or that failed data-backed builds remain retryable.

## Solution

- Make the existing local `document` helper effectful: accept a string-body effect, create its cached text internally, and return the response effect.
- Build the sitemap and AI index through that single lifecycle, removing the intermediate body variables and cached-text type import.
- Keep `robots.txt` separate because it has no data dependency or unavailable outcome; do not widen its document type with an impossible fallback.
- Preserve the existing family service and small document inventory required by ADR-0005. Add no registry, route abstraction, or shared Twin lifecycle.

## Testing Decisions

- Exercise `robots.txt` before either data-backed document and assert that it performs no experience reads.
- Count failed source reads across repeated sitemap and AI-index requests, proving each failed build is retried while each request receives its own 503 response and fallback body.
- Retain route, canonical coverage, XML/Markdown, cache, ETag, conditional-request, and English-only tests unchanged.

## Verification

Run focused discovery tests, `npm run lint`, `npm run type-check`, the complete test suite, and `git diff --check` before committing.
