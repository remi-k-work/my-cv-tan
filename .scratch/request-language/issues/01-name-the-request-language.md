# 01: Name the request language

**What to build:** Add one synchronous `requestLanguage()` adapter that maps GT's request-scoped locale to `SiteLanguage` using the existing preferred-language mapping. The server page loader and the data RPC entry will both use this adapter in ticket 02 instead of composing the mapping themselves. Add a focused test that mocks GT's locale read once and proves a regional tag maps to its supported language and an unsupported tag falls back to English.

The adapter is server-only. The root loader keeps its own raw GT locale read because it also needs the locale for `GTProvider` and the translations snapshot. `DocumentHead` keeps `headLanguage(matches)`, and React keeps GT's hooks. This ticket changes no published behavior and no production caller uses the adapter yet.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] One adapter maps GT's request locale to `SiteLanguage` and is the only new GT locale read.
- [x] A regional tag maps to its supported language.
- [x] An unsupported tag falls back to English.
- [x] The adapter is not imported by client code and does not reach the client bundle.
- [x] The root loader's raw locale read, `DocumentHead`, and React hooks are unchanged.
- [x] Focused tests, type-check, lint, and formatting pass.

## Result

Added `requestLanguage()` in `src/lib/request-language.ts`, composing GT's request-scoped `getLocale()` with the existing preferred-language mapping. The focused test mocks GT's locale read and covers `pl-PL` → `pl`, ` EN-us ` → `en`, and `de-DE` → `en`. No production caller uses the adapter yet; the root loader, head path, and React are untouched. The focused test passed (2 tests), and type-check, lint, and formatting passed.
