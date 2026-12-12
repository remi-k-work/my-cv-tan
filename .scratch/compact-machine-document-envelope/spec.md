# Compact the Machine document response envelope

Status: implemented
Date: 2026-12-12
Scope: Consolidate the single-consumer response-policy helpers in the shared Machine document envelope and remove duplicate route-level revalidation coverage.

## Problem

`machineDocumentResponse` is the sole owner of Machine document HTTP semantics, but its link and outcome policies are split into two private helpers that each return another temporary headers object. The route adapter suite also repeats the envelope and Discovery-route revalidation checks without covering another adapter responsibility.

## Solution

- Compose links, indexing, caching, content type, language, location, and ETag headers in `machineDocumentResponse` itself; keep the cache policy private to its sole consumer instead of exporting it from the shared HTML header module.
- Preserve the total `MachineDocument` union, lazy body access for HEAD and revalidation, and all published response behavior.
- Keep route-level HEAD binding and cookie cleanup tests; rely on the shared envelope and real Discovery routes for conditional-request coverage.
- Add no service, registry, response wrapper, or new runtime dependency.

## Verification

Run focused Machine document tests, lint, typecheck, the complete test suite, and `git diff --check` before committing.
