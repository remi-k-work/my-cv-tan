# 02: Give the unavailable Page head a pure Unavailable fallback owner

Part of the [unavailable-fallback spec](../spec.md).

**What to build:** Introduce the `unavailable-fallback` feature and its pure domain builders: the localized unavailable **Page head** projection, the 503 HTML response envelope and headers, and required-data failure recognition. Move the unavailable fallback copy out of shared site constants into the fallback domain beside the head projection. `DocumentHead` keeps deciding when a route has no publishable page — the existing fail-closed missing-content or non-indexable condition — and delegates the unavailable **Page head** projection to the new pure domain builder. Add pure domain tests for the fallback outcome contract; existing localized-head and route-surface tests keep their assertions and stay green.

**Blocked by:** 01 (Move shared Page head primitives into shared domain)

**Status:** implemented

- [x] A new `unavailable-fallback` feature owns the pure unavailable **Page head** projection through the shared **Page head** primitives.
- [x] The fallback copy lives in the fallback domain rather than shared site constants.
- [x] The fallback domain owns the 503 HTML response envelope and headers, preserving the existing response body and passing through non-HTML responses.
- [x] The fallback domain owns required-data failure recognition shared by later HTML and Machine-document paths.
- [x] `DocumentHead` keeps its existing missing/non-indexable trigger and delegates the unavailable **Page head** projection to the new domain builder.
- [x] New pure domain tests cover the unavailable **Page head** metadata, canonical link, no-index directive, no structured data, the 503 envelope and headers, pass-through behavior, and required-data failure recognition.
- [x] Existing localized-head, route-surface, and cross-surface tests stay green without assertion changes.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implementation on 2027-01-01: added `src/features/unavailable-fallback/domain/` builders for the unavailable Page head (`page-head.ts`, owning `UNAVAILABLE_COPY`), the 503 HTML envelope and headers (`html-response.ts`, now owning `UNAVAILABLE_HEADERS`), and required-data recognition (`required-data.ts`). `localizedHeads` delegates the unavailable head projection to `unavailablePageHead`, while the existing HTML fallback service and Start middleware consume the new response/predicate builders. Existing tests only updated fallback-copy imports. Verified `npm run type-check`, `npm run lint`, `npm run gt:check`, and `npm test` (60 files, 275 tests).
