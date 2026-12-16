# Compare complete Machine document entity tags

Status: implemented
Date: 2026-12-16
Scope: Correct conditional-request parsing and compact payload-header composition in the shared Machine document envelope.

## Problem

`If-None-Match` was split on every comma, but commas are valid inside a quoted entity tag. A crawler sending such a validator received a full `200` representation instead of a bodyless `304`. Relocated responses also repeated the payload-header field list, allowing the shared not-found envelope to drift from other responses.

## Solution

- Validate the complete entity-tag list and extract complete weak or strong tags before weak comparison, following the approach in Effect's static HTTP server.
- Preserve RFC 9110 conditional `GET` and `HEAD` behavior: either method can produce a bodyless `304`; malformed lists and stale validators still produce `200`.
- Declare content type and length once, reusing them for ordinary and relocated responses without adding per-request work to the common path.
- Keep the existing pure response envelope and all family services unchanged; no runtime dependency or new abstraction is needed.

## Verification

Cover strong, weak, listed, wildcard, comma-containing, stale, and malformed validators for both `GET` and `HEAD`; assert relocation changes only `Content-Location`. Run focused Machine document tests, lint, typecheck, and the complete test suite.
