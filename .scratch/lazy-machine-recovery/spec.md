# Prepare Machine recovery envelopes only when recovery occurs

Status: implemented
Date: 2026-12-14
Scope: Remove speculative unavailable-response construction from successful Machine document requests without changing any published response.

## Problem

`recoverUnavailableDocument` eagerly calls `machineDocumentResponse`. That is efficient for fixed Discovery and static-Twin fallbacks, but Experience Twins create their request-addressed recovery pipeline on every request. Consequently, even a successful Experience Twin response first allocates the complete 503 headers and responder.

Eager preparation also builds fixed Discovery and static-Twin fallback envelopes during service initialization even when no failure ever occurs.

## Solution

- Defer reading fallback fields and constructing its response envelope until a `RequiredDataError` actually reaches recovery.
- Memoize the prepared responder and content location after the first failure, retaining one envelope per fixed fallback or Experience recovery pipeline.
- Continue returning a fresh `Response` for every request and preserve logging, status, headers, bodies, retry behavior, and successful-response behavior.

## Testing Decisions

Extend the existing focused recovery test with a successful read that proves fallback fields are untouched. Keep independent-response and complete fallback assertions across repeated failures, and verify the first failure is the only one that prepares the envelope. Existing Twin, Discovery, route, ETag, HEAD, and revalidation suites protect the remaining behavior.

## Verification

Run focused Machine document tests, `npm run lint`, `npm run type-check`, `npm test -- --run`, and `git diff --check` before committing.
