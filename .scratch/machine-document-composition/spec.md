# Streamline cached Machine document composition

Status: implemented
Date: 2026-12-12
Scope: Simplify the Twin service lifecycle, render the finite Experience Twin set concurrently, and remove duplicate list-summary truncation work. Published output and response behavior are unchanged.

## Problem

The Twin service splits each static cached-document operation across an intermediate body variable and a second response function. These wrappers obscure the actual lifecycle: cache a rendered body with its strong ETag, then create a fresh response for each request. Discovery already expresses its deliberately nested cached effect directly and needs no parallel rewrite.

Experience Twins are built and SHA-256-hashed once per runtime, but the finite collection is processed sequentially even though each item is independent.

## Solution

- Fold each static Twin's cache-text and response-lifecycle steps into one `Effect.map`; retain the existing inner tracing span and remove the intermediate body values.
- Build and hash Experience Twins with unbounded Effect concurrency while preserving the source list's entry order.
- Truncate the selected first listing sentence once; an over-long sentence and the full text have the same prefix, so the previous trial truncation was redundant.
- Keep `SourceData`, `MachineDocumentCache`, response envelopes, routes, retry behavior, and family ownership unchanged.

## Verification

The existing service, route, cross-family cache, ETag, conditional-request, English-only, 404, and 503 suites pin behavior. The listing projection test covers both over-long punctuated and unpunctuated sentences. Run lint, typecheck, the complete test suite, and `git diff --check`.
