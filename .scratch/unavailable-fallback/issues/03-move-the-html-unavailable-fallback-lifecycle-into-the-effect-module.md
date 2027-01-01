# 03: Move the HTML Unavailable fallback lifecycle into the Effect module

Part of the [unavailable-fallback spec](../spec.md).

**What to build:** Add the Unavailable fallback Effect module and move the entire HTML fallback lifecycle behind it: request-scoped failure tracking, the response finalizer, and both HTML entry seams — the server page-loader wrapper and the Start request middleware adapter. Page loading and Start wiring call the module without composing tracking and application, and the middleware adapter applies the envelope only to router-rendered HTML responses. Keep the internal `Request` marker isolated per request and consumed once, log the failure even if logging fails, and preserve the exact 503 status, status text, headers, and router error body behavior. Delete the old HTML-only fallback feature and update runtime layer wiring. Move the HTML fallback service tests to the new module seam, update the route integration test to drive the module's response seam while keeping its metadata/headers/status/body assertions, and amend ADR-0003 in place with the new module name and expanded fallback responsibility.

**Blocked by:** 02 (Give the unavailable Page head a pure Unavailable fallback owner)

**Status:** ready-for-agent

- [ ] The Unavailable fallback Effect module owns request-scoped HTML tracking and the HTML response finalizer.
- [ ] The module owns both HTML entry seams: the server page-loader wrapper and the Start request middleware adapter.
- [ ] Page loading and Start wiring no longer import or compose request tracking and response application themselves.
- [ ] Only `RequiredDataError` marks a request unavailable; the mark is isolated per request and consumed once.
- [ ] Only router-rendered HTML responses receive the 503 envelope; status, status text, headers, and body preservation are unchanged.
- [ ] The loader failure is still logged before the error returns and before marking even if logging fails.
- [ ] The old HTML-only fallback feature is deleted and no parallel fallback module remains.
- [ ] Runtime layer wiring provides the new module wherever the HTML lifecycle runs.
- [ ] The HTML fallback module tests cover request isolation, consume-once marking, only-`RequiredDataError` marking, only-HTML application, logging, and the 503 envelope.
- [ ] The route integration test drives the module's response seam and keeps its existing metadata, headers, status, and body assertions without a new middleware harness.
- [ ] ADR-0003 is amended in place with the new module name and expanded fallback responsibility.
- [ ] Typecheck, lint, and the full test suite are green.

## Comments
