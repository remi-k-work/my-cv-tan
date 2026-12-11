# Carry strong ETags with the cached Machine document body

Status: implemented
Date: 2026-12-12
Scope: Compute a Machine document's strong ETag beside its request-invariant body, so a repeat request compares a string instead of re-reading and SHA-256-hashing the body. Published bodies, headers, statuses, and ETag values are unchanged.

## Problem Statement

The previous pass cached every successful Machine document body once per runtime (ADR-0002). The route adapter still turned each cached string into a `Response` and then, on every request, buffered that body and hashed it with SHA-256 to publish a strong `ETag`. Conditional requests therefore paid the full body read and hash even though the bytes could not change.

## Solution

- A Machine document body is cached with its strong ETag: `cacheMachineDocumentText` hashes the UTF-8 bytes once, when the cached body is first built.
- `machineDocumentResponse` accepts the precomputed ETag and publishes it on the response envelope. The route adapter uses an existing `ETag` directly and only falls back to buffering and hashing for responses that arrive without one.
- `DiscoveryDocuments` and `TwinDocuments` resolve `Digest` once at Layer creation and pass its service shape to the cache helper, so service methods do not leak a `Digest` requirement to callers.
- Experience Twins are hashed once while the per-slug body map is built; static Twins and Discovery documents hash when their cached body is first requested.
- `Digest.layerWebCrypto` moves into the Machine document layer composition via `provideMerge`, so the route adapter still receives `Digest` for unmatched responses.

## Testing Decisions

- `discovery-documents.test.ts` and `twin-documents.test.ts` assert a 64-character quoted strong ETag and that repeated responses reuse the same tag.
- `discovery-routes.test.ts` revalidates all three Discovery documents through the real routes and expects `304` with the same ETag and an empty body.
- `machine-document-route.test.ts` covers an incoming response that already carries an ETag, proving the adapter honors it rather than replacing it.
- Existing envelope, body-cache, Twin, and Discovery tests remain unchanged.

## Verification

`npm run type-check`, `npm run lint`, `npm test`, and `npm run build`.