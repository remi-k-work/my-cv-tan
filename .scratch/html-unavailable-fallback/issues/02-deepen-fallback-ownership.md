# 02: Deepen the Unavailable fallback ownership

**What to build:** A dedicated **Negotiated HTML Unavailable fallback** module that owns both the unavailable **Page head** projection and the existing request-marking and response-downgrade implementation. The module exposes only those two entry points; fallback copy, headers, eligibility, and request storage remain implementation details. `routeHead` continues deciding when the unavailable head applies from route state.

Move the shared identity-metadata helper into a neutral document-head projection so root, not-found, and unavailable identities reuse it without duplication or circular dependencies. Move the runtime fallback implementation and its focused test out of the data feature, keeping that test's assertions unchanged apart from import updates. Update all production importers. Keep the `WeakSet<Request>` mechanism, single-use semantics, and request-identity requirement intact.

The integration contract added by ticket 1 must remain green. **Twin**, **Discovery document**, and **Not-found fallback** behavior remain unchanged. Make no glossary or ADR changes.

**Blocked by:** 01 — Lock the Negotiated HTML fallback contract

**Status:** resolved

- [x] The dedicated module owns the unavailable **Page head** projection, request marking, and response downgrade behind a narrow interface.
- [x] `routeHead` still selects the unavailable head from route state.
- [x] The neutral identity-metadata helper is shared by root identity and unavailable identity without duplication or circular dependencies.
- [x] The fallback runtime implementation and focused test no longer live in the data feature.
- [x] Every production importer uses the new ownership location.
- [x] The `WeakSet<Request>`, one-shot marking, and same-request requirement are unchanged.
- [x] The complete-response integration test from ticket 1 passes without weakening its assertions.
- [x] Existing focused fallback and page-head tests remain and pass with only necessary import updates.
- [x] **Twin**, **Discovery document**, and **Not-found fallback** behavior and tests are unchanged.
- [x] No glossary entry or ADR is added or changed.
- [x] The full test suite, type checking, linting, and formatting pass.

## Result

The **Unavailable fallback** now lives in `src/features/html-unavailable-fallback/`: `domain/unavailable-head.ts` owns the pure **Page head** projection and `services/html-unavailable-fallback.ts` owns request marking and response downgrade. `routeHead` still selects the unavailable head from route state. The shared `identityMeta` helper moved to `src/features/document-head/domain/identity-meta.ts`, which both root identity and unavailable identity import; the module graph is acyclic, and the only cross-feature edges are the fallback domain reading document-head models plus `routeHead` reading the fallback's pure head projection. Neither feature imports the other's runtime service. The runtime implementation and its focused test left the data feature, and every production importer points at the new location; the `WeakSet<Request>`, one-shot semantics, and same-request requirement are unchanged. Focused suites passed (3 files / 8 tests), the full suite passed (38 files / 179 tests), and type checking, linting, formatting, and `gt:check` passed.
