# 02: Retire the ExperiencePublication service and loader layers

Part of the [retire-experience-publication spec](../spec.md).

**What to build:** The `ExperiencePublication` Effect service and its test are deleted. Page loaders call the pure Experience publication projection directly, accepting fresh publication arrays per call with no memo replacement, while the pure domain publication module and its `ExperiencePublication<Entry>` interface stay unchanged. Every publication layer and environment requirement is removed from the server and client managed runtimes, loader helpers and page-loader types, the server loader, and tests; the server page-loader runner loses the extra generic environment it only needed to thread the layer and returns to its `Data | HtmlUnavailableFallback` environment. Memo-specific tests and layer provisions are deleted, while loader/Discovery publication parity, loader behavior, and route-surface tests stay green.

**Blocked by:** 01 (make the page-head cache own its content-based keys)

**Status:** ready-for-agent

- [ ] The `ExperiencePublication` service and its dedicated test are deleted; the pure domain publication module and its `ExperiencePublication<Entry>` interface are unchanged.
- [ ] Overview and detail loaders call the pure publication projection directly and return the same filtered, grouped, and ordered data with fresh arrays per call.
- [ ] Publication layers are removed from both managed runtimes, and the publication requirement is removed from client/server loader helpers, page-loader types, the server loader, and the server page-loader runner's extra generic environment.
- [ ] The source-list-identity publication reuse tests are deleted and loader tests no longer provide `ExperiencePublication.layer`.
- [ ] Loader/Discovery parity, concurrency, known-slug, not-found/unpublished-slug, education/contact, server-loader-language, and route-surface tests pass.
- [ ] No ADR, glossary, dependency, translation, Data, route, Discovery, or Surface output change; typecheck, lint, and tests are green.
