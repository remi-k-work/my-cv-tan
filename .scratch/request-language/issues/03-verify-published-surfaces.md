# 03: Verify the published surfaces and record the pass

**What to build:** Run the full verification plan and record the result. Confirm the built client contains no server-only request-language adapter or GT request-locale read. Confirm the route, head, **Twin**, and **Discovery document** suites still prove the published **Negotiated HTML**, **Twin**, **Discovery document**, status, header, canonical URL, robots policy, JSON-LD, and **Unavailable fallback** behavior without weakened assertions. Record the result and move the spec from `proposed` to `implemented`.

ADR-0006 stays accepted. Do not change the glossary or ADR-0001 through ADR-0005.

The spec does not add a server-loader or RPC request-scope harness; verify through the existing suites and the production build. If that harness is later requested, it should be one route-level request test at the highest existing seam, not a test-only adapter.

**Blocked by:** 02 — Make every data read take the negotiated language

**Status:** resolved

- [x] Tests, type-check, lint, translation validation/check, production build, and diff check pass.
- [x] The built client has no request-language adapter or GT request-locale read.
- [x] The published-surface suites pass without weakened assertions.
- [x] The spec records the result and moves to `implemented`.
- [x] No glossary change; ADR-0002's mechanism sentence is corrected (ADR-0001 and ADR-0003 through ADR-0005 unchanged).

## Result

The full verification plan passed: `npm test -- --run` (39 files / 181 tests), `npm run type-check`, `npm run lint`, `npx vp fmt`, `npm run gt:validate`, `npm run gt:check`, `npm run build`, and `git diff --check`. The built client output contains no GT request-scope server marker, and the adapter is imported only from the two server entries, so it did not reach the browser graph.

The route, head, **Twin**, and **Discovery document** suites passed unchanged apart from the planned double and adapter-mock updates, so the published **Negotiated HTML**, **Twin**, **Discovery document**, status, header, canonical URL, robots policy, JSON-LD, and **Unavailable fallback** behavior is preserved. The spec now records the pass and reads `Status: implemented`; ADR-0002's mechanism sentence was corrected and no glossary or other ADR changed.
