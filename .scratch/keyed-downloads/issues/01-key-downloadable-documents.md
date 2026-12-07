# 01: Key Downloadable documents by identity

**What to build:** Give each **Downloadable document** a stable `key` beside its `label` and `path`, and resolve a document's path through that key. The inventory stays one ordered list and remains the single source of truth. Add a total accessor that maps a key to its document record; the key union is derived from the list. Reimplement the header's language-aware CV helper over the keyed inventory and delete the private CV-path map. Make the education page's certificates anchor read the `certificates` key, dropping the label comparison and the `undefined` fallback. The **Twin**, **AI index**, and sitemap keep reading the ordered list, so their published bytes, order, paths, and labels are unchanged.

No glossary change and no ADR. Labels stay the registered English copy; whether they remain registered for translation is out of scope.

**Blocked by:** None

**Status:** resolved

- [x] The inventory is one ordered list of `{ key, label, path }` entries; the key union is derived from it.
- [x] A total `downloadableDocument(key)` accessor returns the document record; there is no `Option`/`undefined` at call sites.
- [x] `cvPdfHref(language)` is derived from the inventory; the private `CV_PATHS` map is gone; the header call site is unchanged.
- [x] The education certificates anchor reads the `certificates` key; the label comparison, search, and dead fallback are removed.
- [x] **Twin**, **AI index**, and sitemap output is byte-identical (same set, paths, labels, order).
- [x] New domain test covers key uniqueness, stable order, key-to-path resolution, and the language-aware CV helper; `machine-readable-identity` stays green.
- [x] Type-check, lint, tests, translation validation/check, build, and `git diff --check` pass.
- [x] No glossary change and no ADR.

## Result

`DOWNLOADABLE_DOCUMENTS` keeps its ordered list and gains a derived `DownloadableDocumentKey` union. `downloadableDocument(key)` resolves a document through a `Map`, with a guard that turns a missing entry into a hard error rather than a dead link. `cvPdfHref(language)` now reads `downloadableDocument(\`cv-${language}\`).path`, so the private `CV_PATHS` map is gone and the header call site is unchanged. The education certificates anchor reads `downloadableDocument("certificates").path`; the `Array.findFirst` label comparison and the `undefined` fallback are removed.

The **Twin**, **AI index**, and sitemap still read the ordered list and its `path` field, so their published bytes, order, paths, and labels are unchanged; `gt:check` confirmed the catalogs did not move. The new domain suite proves key uniqueness, stable order, key-to-path resolution, and both CV paths. `npm test -- --run` passed (40 files / 185 tests), along with type-check, lint, formatting, `gt:validate`, `gt:check`, the build, and `git diff --check`.

Residual gap as planned: no component render harness for the animated certificates component; the anchor target is covered by the domain seam and the type-check.