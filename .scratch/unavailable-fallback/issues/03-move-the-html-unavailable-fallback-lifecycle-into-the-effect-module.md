# 03: Move the HTML Unavailable fallback lifecycle into the Effect module

Part of the [unavailable-fallback spec](../spec.md).

**What to build:** Add the Unavailable fallback Effect module and move the entire HTML fallback lifecycle behind it: request-scoped failure tracking, the response finalizer, and both HTML entry seams — the server page-loader wrapper and the Start request middleware adapter. Page loading and Start wiring call the module without composing tracking and application, and the middleware adapter applies the envelope only to router-rendered HTML responses. Keep the internal `Request` marker isolated per request and consumed once, log the failure even if logging fails, and preserve the exact 503 status, status text, headers, and router error body behavior. Delete the old HTML-only fallback feature and update runtime layer wiring. Move the HTML fallback service tests to the new module seam, update the route integration test to drive the module's response seam while keeping its metadata/headers/status/body assertions, and amend ADR-0003 in place with the new module name and expanded fallback responsibility.

**Blocked by:** 02 (Give the unavailable Page head a pure Unavailable fallback owner)

**Status:** implemented

- [x] The Unavailable fallback Effect module owns request-scoped HTML tracking and the HTML response finalizer.
- [x] The module owns both HTML entry seams: the server page-loader wrapper and the Start request middleware adapter.
- [x] Page loading and Start wiring no longer import or compose request tracking and response application themselves.
- [x] Only `RequiredDataError` marks a request unavailable; the mark is isolated per request and consumed once.
- [x] Only router-rendered HTML responses receive the 503 envelope; status, status text, headers, and body preservation are unchanged.
- [x] The loader failure is still logged before the error returns and before marking even if logging fails.
- [x] The old HTML-only fallback feature is deleted and no parallel fallback module remains.
- [x] Runtime layer wiring provides the new module wherever the HTML lifecycle runs.
- [x] The HTML fallback module tests cover request isolation, consume-once marking, only-`RequiredDataError` marking, only-HTML application, logging, and the 503 envelope.
- [x] The route integration test drives the module's response seam and keeps its existing metadata, headers, status, and body assertions without a new middleware harness.
- [x] ADR-0003 is amended in place with the new module name and expanded fallback responsibility.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implementation on 2027-01-01: added `src/features/unavailable-fallback/services/unavailable-fallback.ts` with `trackPageLoader`, `finalizeResponse`, and `finalizeRouterResult`; moved the thin TanStack Start middleware adapter to `src/features/unavailable-fallback/request-middleware.ts`; wired `pages.server.ts`, `start.ts`, and `runtime-server.ts` through the new module; moved and expanded the service tests; pointed the route integration test at the module response seam; deleted `src/features/html-unavailable-fallback`; amended ADR-0003. Verified typecheck, lint, and the full test suite (60 files, 280 tests).
- Review follow-up: aligned the ADR-0003 wording with the HTML lifecycle implemented here and replaced native nullish/optional-chaining assertions in the new tests with Effect `Option` reads per ADR-0008.
