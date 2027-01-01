# 02: Retire the ExperiencePublication service and loader layers

Part of the [retire-experience-publication spec](../spec.md).

**What to build:** The `ExperiencePublication` Effect service and its test are deleted. Page loaders call the pure Experience publication projection directly, accepting fresh publication arrays per call with no memo replacement, while the pure domain publication module and its `ExperiencePublication<Entry>` interface stay unchanged. Every publication layer and environment requirement is removed from the server and client managed runtimes, loader helpers and page-loader types, the server loader, and tests; the server page-loader runner loses the extra generic environment it only needed to thread the layer and returns to its `Data | HtmlUnavailableFallback` environment. Memo-specific tests and layer provisions are deleted, while loader/Discovery publication parity, loader behavior, and route-surface tests stay green.

**Blocked by:** 01 (make the page-head cache own its content-based keys)

**Status:** implemented

- [x] The `ExperiencePublication` service and its dedicated test are deleted; the pure domain publication module and its `ExperiencePublication<Entry>` interface are unchanged.
- [x] Overview and detail loaders call the pure publication projection directly and return the same filtered, grouped, and ordered data with fresh arrays per call.
- [x] Publication layers are removed from both managed runtimes, and the publication requirement is removed from client/server loader helpers, page-loader types, the server loader, and the server page-loader runner's extra generic environment.
- [x] The source-list-identity publication reuse tests are deleted and loader tests no longer provide `ExperiencePublication.layer`.
- [x] Loader/Discovery parity, concurrency, known-slug, not-found/unpublished-slug, education/contact, server-loader-language, and route-surface tests pass.
- [x] No ADR, glossary, dependency, translation, Data, route, Discovery, or Surface output change; typecheck, lint, and tests are green.

## Comments

- Implementation on 2027-01-01: deleted `src/features/experience/services/publication.ts` and its test; loaders call `projectPublishedExperiences` directly; removed publication layers from server/client runtimes, loader types/helpers, and tests; `runServerPageLoader` dropped its extra generic environment. Deleted the source-list-identity reuse test. Verified `npm run type-check`, `npm run lint`, and `npx vp test run` (57 files, 272 tests).
