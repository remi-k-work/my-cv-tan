# 04: Route Machine-document recovery through the Unavailable fallback owner

Part of the [unavailable-fallback spec](../spec.md).

**What to build:** Extend the Unavailable fallback Effect module so it constructs the unavailable **Machine document** outcome and responder from a **Surface**'s fallback body and existing document identity. Update the **Twin** and **Discovery document** families to supply only their fallback body and identity instead of constructing unavailable outcome literals. The shared Machine-document response builder keeps owning the Machine-document response envelope (outcome status, headers, content type, links, conditional requests, and `HEAD`), and the Machine-document cache keeps owning the prepared recovery responder cache, depending on the Unavailable fallback module for the recovery decision and fallback outcome construction. Preserve retryable failed builds and per-runtime reuse of successful fallbacks. Update runtime and test layer wiring, add module-level recovery tests, keep existing cache, response, Twin, and Discovery assertions with only import/wiring updates, and amend ADR-0005 in place to record shared fallback outcome and recovery ownership while family document lifecycle and body ownership remain unchanged.

**Blocked by:** 03 (Move the HTML Unavailable fallback lifecycle into the Effect module)

**Status:** implemented

- [x] The Unavailable fallback module constructs the unavailable **Machine document** outcome and responder from a Surface fallback body and existing document identity.
- [x] Twin and Discovery families supply only fallback body text and their existing identity; no unavailable outcome literals remain at call sites.
- [x] The shared Machine-document response builder keeps owning the Machine-document response envelope and conditional/`HEAD` behavior.
- [x] The Machine-document cache keeps owning the prepared recovery responder cache, including capacity, eviction, and reuse behavior.
- [x] The Machine-document cache depends on the Unavailable fallback module for the recovery decision and fallback outcome construction.
- [x] Failed Machine-document builds remain retryable and successful fallbacks stay reused per runtime.
- [x] Runtime and test layer wiring provides the Unavailable fallback module wherever the Machine-document cache runs.
- [x] Module-level recovery tests cover fallback outcome construction from a Surface body and identity.
- [x] Existing Machine-document cache, Machine-document response, Twin, and Discovery tests keep their behavior assertions and stay green with only import and layer-wiring updates.
- [x] ADR-0005 is amended in place to record shared fallback outcome and recovery ownership while family document lifecycle and body ownership stay unchanged; Machine-document lifecycle reconciliation remains out of scope.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implementation on 2027-01-01: added pure `unavailable-fallback` domain Machine-document outcome/responder builders; extended `UnavailableFallback` with the required-data recovery decision; `MachineDocumentCache` now depends on the fallback feature for recovery decisions and fallback construction while keeping the prepared recovery cache; `serveKeyed` accepts fallback body plus identity so the Twin family no longer constructs unavailable outcomes; runtime, test helper, and cache test layers provide the fallback service; added module-level recovery and domain construction tests and amended ADR-0003 and ADR-0005. Verified typecheck, lint, and the full test suite (61 files, 282 tests).
- Review follow-up: moved pure Machine-document builders and cross-boundary models into `unavailable-fallback/domain`, derived the data-backed identity vocabulary from `MachineDocumentIdentity`, covered non-`RequiredDataError` pass-through, removed optional-property handling and pure `Effect.sync` wrappers from the cache, and refreshed stale ADR helper names.
