# 02: Make every data read take the negotiated language

**What to build:** Make the negotiated `SiteLanguage` an explicit input to **Data** and resolve it once at each data entry. **Data**'s three reads take the language; remove GT from **Data** and delete the source-prefixed read family. The server page loader resolves the language once and builds the three localized `PageData` effects route loaders already consume. `PageData` keeps its three members and success types; its type may become explicit because **Data**'s members are now functions, but its public shape does not change.

Each data RPC handler resolves the language when it executes with `Effect.suspend`; the handler layer may still be acquired once. Do not add an RPC payload field, middleware, or router context. The **Twin** and **Discovery document** modules derive their English required reads locally with `SOURCE_LANGUAGE` and `requireData`, keeping their 503 recovery and span names. Update the unavailable **Data** double and the Discovery test double to the parameterized shape; assert the Discovery reads receive the **Source language** and that the education read is never called.

Rewrite the **Data** tests to pass `"en"` and `"pl"` explicitly, prove that a read created with one language keeps it after another language read is created, and remove the GT mock. Preserve every published **Negotiated HTML**, **Twin**, **Discovery document**, status, header, canonical URL, robots policy, JSON-LD, and fallback behavior. Do not change route files, the head feature, the translation service, or any React module.

This is a coordinated retype, not an expand–contract sequence: the member signatures are compile-coupled, and a temporary second read family would reintroduce the duplication this ticket removes. Do not split the consumers into separately landing batches.

**Blocked by:** 01 — Name the request language

**Status:** resolved

- [x] **Data** exposes only the three language-parameterized reads; no GT import and no source-prefixed reads.
- [x] The server page loader resolves the language once, passes the localized effects, and keeps its error logging, request marking, and abort behavior.
- [x] Each RPC handler resolves at execution; handlers are still acquired once; the protocol and payload are unchanged.
- [x] **Twin** and **Discovery document** reads use the **Source language** locally; span names and 503 recovery are unchanged; Discovery never reads education.
- [x] **Data** tests use explicit languages, prove captured language, and do not mock GT; the adapter test from ticket 01 remains the only GT locale mock.
- [x] `PageData`, route loaders, the client loader, `DocumentHead`, the root loader, and React keep their public shapes and behavior.
- [x] The full test suite, type-check, lint, translation validation/check, build, and `git diff --check` pass.
- [x] No glossary change; ADR-0002's mechanism sentence is corrected and ADR-0006 records the consumer-side derivation.

## Result

**Data**'s three reads now take `SiteLanguage`; the GT import and the `sourceExperienceList`/`sourceEducationList` family are gone. `serverLoader` calls `requestLanguage()` once before running the request effect and builds the three localized `PageData` effects; `PageData` is now an explicit three-effect type with the same members and success types. Each data RPC handler wraps the read in `Effect.suspend` and resolves the language when it executes. `TwinDocuments` and `DiscoveryDocuments` derive their English required reads with `SOURCE_LANGUAGE` and `requireData`, keeping their span names and 503 recovery.

The unavailable **Data** double returns `Effect.succeedNone` from all three reads, and the Discovery test double asserts the read receives `SOURCE_LANGUAGE` while education stays unread. The **Data** tests use explicit `"en"`/`"pl"`, drop the GT mock, and prove a read keeps the language it was created with. The fallback integration test now mocks the request-language adapter because it does not establish a GT request scope.

All 39 test files / 181 tests passed, along with type-check, lint, formatting, translation validation, translation cleanliness, the production build, and `git diff --check`.
