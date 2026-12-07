# 01: Lock the Negotiated HTML fallback contract

**What to build:** A route-level behavioral test that proves one failed **Negotiated HTML** request produces the complete **Unavailable fallback** response. The test injects a `RequiredDataError` through the existing **Data** test adapter, then drives the real loader, request marker, merged **Page head**, and real start middleware with one identical `Request`. Export the existing HTML response middleware by name so the test crosses the production seam instead of locating it by array position.

The test asserts the published fallback contract: 503 status, unavailable HTTP headers, the route's own canonical URL, fallback title and description, `noindex` directives, absence of a **Structured-data graph**, and preservation of the supplied response body. It does not assert TanStack's default error markup. No published behavior changes.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The existing HTML response middleware is exported by name without changing its behavior or position in the request pipeline.
- [x] The test triggers a real `RequiredDataError` through the existing **Data** test adapter.
- [x] The loader, request marker, route heads, and middleware all observe the same `Request` instance.
- [x] The test invokes the real production middleware and renders the merged root and route heads.
- [x] The test asserts the 503 status, unavailable headers, canonical URL, fallback title and description, `noindex` directives, and absence of structured data.
- [x] The test asserts that the supplied response body is preserved without asserting TanStack's default error markup.
- [x] No **Twin**, **Discovery document**, or **Not-found fallback** behavior changes.
- [x] Existing focused tests, type checking, and linting pass.

## Result

The HTML response middleware is now exported by name without changing its behavior or pipeline position. One route-level test drives the unavailable **Data** adapter through the real server loader, request marker, merged root and route heads, and middleware with one identical `Request`. Focused suites passed (4 files / 21 tests), the full suite passed (38 files / 179 tests), and type-checking and linting passed.
