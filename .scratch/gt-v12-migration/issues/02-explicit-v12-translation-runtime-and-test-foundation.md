# 02: Explicit v12 translation runtime and test foundation

**What to build:** Page heads, structured-data graphs, Twins, and other pure projections can resolve explicit English and Polish **Localizer**s from the migrated v12 message-tree catalogs without reading ambient GT request state or the global cache. **Source projections** continue to bypass translation lookup while formatting dynamic messages. The existing test helpers resolve the same dictionary-backed localizers through shared v12 test initialization.

**Blocked by:** 01.

**Status:** implemented

- [x] `Translate` is retyped to v12 `M`, accepting plain strings, `msg` messages, and nullable inputs with typed value overrides; the `Localizer` shape remains language plus translate, and pure projections/helpers keep receiving it by injection.
- [x] The translation loader's dictionary schema accepts v12 string-or-message-tree values while preserving the existing typed localizer-resolution error for import and validation failures.
- [x] Dictionary loading still supports locale variants, regional locale normalization, and unsupported-locale fallback to the source dictionary.
- [x] Explicit localizers are constructed synchronously from the statically imported dictionaries using `createMessages` with translation lookup keyed by the lookup options' message-tree hash, not ambient `getGT`/`getMessages` or the global cache.
- [x] `SOURCE_LOCALIZER` uses the v12 source lookup path so it formats dynamic source messages with holes while never consulting translations.
- [x] Shared Vitest GT configuration/catalog initialization is in place against the committed dictionaries, and explicit dictionary-backed `testLocalizer` and `testTranslate` replace the v11 test bootstrap.
- [x] DocumentHead service tests mock the explicit localizer-resolution seam instead of the removed internal GT getter, preserving source bypass, cache reuse, concurrent sharing, failure fallback, retry on a new match chain, and fail-closed `noindex` behavior.
- [x] Translation runtime tests cover catalog loading, validation failures, locale variants, explicit localizer construction, and source localizer behavior.
- [x] `gt-react` is added as an explicit dev dependency only if the test setup imports its provider/testing entry; all removed v11 runtime APIs are gone from production runtime/domain modules.
- [x] Focused translation-runtime, DocumentHead, and source-localizer suites pass; no new production seam is introduced.

## Comments

- Implementation on 2026-12-19: retyped `Translate` to v12 `M`; widened the translation dictionary schema to string-or-message-tree values; built explicit `createMessages` localizers keyed by `options.$_hash` and rebuilt `SOURCE_LOCALIZER` with `lookupSource`; added shared Vitest `initializeTestCatalog` setup and dictionary-backed test helpers; updated DocumentHead tests to mock `resolveLocalizer`; added translation-runtime, validation/import-failure, and source-localizer tests. Focused suites pass (14 tests across 4 files); remaining full-suite failures are the v11 call-site and coverage work scheduled for tickets 03-06.
