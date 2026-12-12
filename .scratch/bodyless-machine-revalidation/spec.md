# Revalidate Machine documents without constructing their bodies

Status: implemented
Date: 2026-12-12
Scope: Move conditional-request and HEAD handling into the shared Machine document response envelope, and pass the request through the existing family services.

## Problem Statement

Every served Machine document has a cached body and strong ETag, but the route adapter receives a complete body-bearing `Response` before replacing it with a bodyless `304` or HEAD response. Revalidation therefore allocates a representation it never transfers, and response semantics are split between the envelope and route adapter.

## Solution

- Let `machineDocumentResponse` accept the current request, derive the normal headers first, and select a full, HEAD, or `304` response before reading the document body.
- Pass the request through the existing `DiscoveryDocuments` and `TwinDocuments` members to that one envelope.
- Reduce the route adapter to running the document effect and cleaning middleware cookie state; delete its duplicate ETag, conditional-request, and HEAD implementation.
- Preserve cached bodies and ETags, response headers, fallback behavior, routes, and family-service ownership.

## Testing Decisions

Test the shared envelope with normal, HEAD, matching and non-matching conditional requests. Use a body getter to prove matching revalidation never reads the body. Retain route-level GET/HEAD/revalidation checks and all cache, identity, fallback, and coverage tests.

## Verification

Run focused Machine document tests, `npm run lint`, `npm run type-check`, the complete test suite, and `git diff --check` before committing.
