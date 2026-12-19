# 02: Explicit v12 translation runtime and test foundation

**What to build:** Page heads, structured-data graphs, Twins, and other pure projections can resolve explicit English and Polish **Localizer**s from the migrated v12 message-tree catalogs without reading ambient GT request state or the global cache. **Source projections** continue to bypass translation lookup while formatting dynamic messages. The existing test helpers resolve the same dictionary-backed localizers through shared v12 test initialization.

**Blocked by:** 01.

**Status:** ready-for-agent

- [ ] `Translate` is retyped to v12 `M`, accepting plain strings, `msg` messages, and nullable inputs with typed value overrides; the `Localizer` shape remains language plus translate, and pure projections/helpers keep receiving it by injection.
- [ ] The translation loader's dictionary schema accepts v12 string-or-message-tree values while preserving the existing typed localizer-resolution error for import and validation failures.
- [ ] Dictionary loading still supports locale variants, regional locale normalization, and unsupported-locale fallback to the source dictionary.
- [ ] Explicit localizers are constructed synchronously from the statically imported dictionaries using `createMessages` with translation lookup keyed by the lookup options' message-tree hash, not ambient `getGT`/`getMessages` or the global cache.
- [ ] `SOURCE_LOCALIZER` uses the v12 source lookup path so it formats dynamic source messages with holes while never consulting translations.
- [ ] Shared Vitest GT configuration/catalog initialization is in place against the committed dictionaries, and explicit dictionary-backed `testLocalizer` and `testTranslate` replace the v11 test bootstrap.
- [ ] DocumentHead service tests mock the explicit localizer-resolution seam instead of the removed internal GT getter, preserving source bypass, cache reuse, concurrent sharing, failure fallback, retry on a new match chain, and fail-closed `noindex` behavior.
- [ ] Translation runtime tests cover catalog loading, validation failures, locale variants, explicit localizer construction, and source localizer behavior.
- [ ] `gt-react` is added as an explicit dev dependency only if the test setup imports its provider/testing entry; all removed v11 runtime APIs are gone from production runtime/domain modules.
- [ ] Focused translation-runtime, DocumentHead, and source-localizer suites pass; no new production seam is introduced.
