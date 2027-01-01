# 02: Give the unavailable Page head a pure Unavailable fallback owner

Part of the [unavailable-fallback spec](../spec.md).

**What to build:** Introduce the `unavailable-fallback` feature and its pure domain builders: the localized unavailable **Page head** projection, the 503 HTML response envelope and headers, and required-data failure recognition. Move the unavailable fallback copy out of shared site constants into the fallback domain beside the head projection. `DocumentHead` keeps deciding when a route has no publishable page — the existing fail-closed missing-content or non-indexable condition — and delegates the unavailable **Page head** projection to the new pure domain builder. Add pure domain tests for the fallback outcome contract; existing localized-head and route-surface tests keep their assertions and stay green.

**Blocked by:** 01 (Move shared Page head primitives into shared domain)

**Status:** ready-for-agent

- [ ] A new `unavailable-fallback` feature owns the pure unavailable **Page head** projection through the shared **Page head** primitives.
- [ ] The fallback copy lives in the fallback domain rather than shared site constants.
- [ ] The fallback domain owns the 503 HTML response envelope and headers, preserving the existing response body and passing through non-HTML responses.
- [ ] The fallback domain owns required-data failure recognition shared by later HTML and Machine-document paths.
- [ ] `DocumentHead` keeps its existing missing/non-indexable trigger and delegates the unavailable **Page head** projection to the new domain builder.
- [ ] New pure domain tests cover the unavailable **Page head** metadata, canonical link, no-index directive, no structured data, the 503 envelope and headers, pass-through behavior, and required-data failure recognition.
- [ ] Existing localized-head, route-surface, and cross-surface tests stay green without assertion changes.
- [ ] Typecheck, lint, and the full test suite are green.

## Comments
