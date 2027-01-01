# 01: Remove the per-match-chain resolution cache from DocumentHead

Part of the [page-head-cache-identity spec](../spec.md).

**What to build:** `DocumentHead` no longer keys resolution work or fallback decisions by match-chain identity. Every state, root head, and page head call derives the route state from the supplied match chain through the existing pure projection, with no per-match-chain cache or semaphore. Successful Localizer resolution remains shared per site language through the existing success-only cache, including concurrent first callers; a failed resolution is never retained, logs a warning, falls back to Source language copy with no-index metadata and headers, and is retried by each callback. `localizedHeads` stays the single owner of cached Root heads and Page heads with its existing explicit keys, content equality, and per-Localizer closures. Route callbacks, response headers, rendered output, runtime wiring, and the `DocumentHead` service interface stay unchanged. The document-head service tests that pin match-chain object identity and per-chain caching are rewritten for equal output, shared successful resolution, and fail-closed fallback with retry; localized-heads content-key tests and route-surface head/headers tests stay unchanged.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The per-match-chain resolution cache and serializing semaphore are deleted from `DocumentHead`; no match-chain reference is used as a cache key.
- [ ] Route state is derived from the supplied match chain on every call, and repeated or equal match chains produce equal state and head output.
- [ ] Successful Localizer resolution is shared per language across repeated and concurrent calls through the success-only cache; Source language remains dictionary-free.
- [ ] Failed Localizer resolution is not retained: each callback logs a warning, falls back to source-copy no-index metadata and headers, and later calls retry.
- [ ] `localizedHeads` remains the single cache owner for Root heads and Page heads with its existing explicit keys and content equality, and `DocumentHead` composes over it.
- [ ] Document-head service tests are rewritten for the remaining behavior; localized-heads content-key tests and route-surface head/headers tests stay unchanged; no new test harness is added.
- [ ] No ADR, glossary, dependency, translation, data, route, runtime-layer, or rendered-output change; typecheck, lint, and tests are green.
