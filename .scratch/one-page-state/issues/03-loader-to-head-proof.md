# 03: Prove the loader-to-head seam and freeze published output

**What to build:** Add the route surface test that runs a real loader and feeds its Page state to the route `head()`, update the remaining `list` fixtures, and run the full verification. Published metadata, JSON-LD, URLs, Twins, sitemap, AI index, statuses, headers, and fallback bodies stay unchanged.

**Blocked by:** 02

**Status:** implemented

- [x] In `src/routes/__tests__/-surfaces.test.ts`, update the home, education, and contact inputs to Page-typed states.
- [x] Add one loader-to-head test: run `loadIndex` with `Option.none()` and `Option.some(sampleEmployment.slug)` against a small `PageData` source, pass each returned state to `headOf(IndexRoute, ...)`, and assert the published home and Experience heads.
- [x] Assert the home title and canonical, and the Experience Open Graph type and canonical.
- [x] Remove any remaining `type: "list"` fixture or branch.
- [x] Keep `html-unavailable-fallback.test.ts`, `page-head.test.ts`, `cross-surface-identity.test.ts`, and `twin-routes.test.ts` behavior unchanged.
- [x] Run `npm test -- --run`.
- [x] Run `npm run type-check`.
- [x] Run `npm run lint`.
- [x] Run `npm run gt:validate` and `npm run gt:check`.
- [x] Run `npm run build`.
- [x] Run `git diff --check`.
- [x] Confirm no published output changed.
