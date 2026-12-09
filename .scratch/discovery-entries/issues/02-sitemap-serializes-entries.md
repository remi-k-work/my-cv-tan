# 02: Serialize Discovery entry in the sitemap

**What to build:** The sitemap's fixed entries derive from `DISCOVERY_ENTRIES`; the sitemap no longer reads page settings or download settings directly. Published `sitemap.xml` stays unchanged.

**Blocked by:** 01

**Status:** implemented

- [x] `FIXED_SITEMAP_ENTRIES` maps `DISCOVERY_ENTRIES` to the internal `SitemapEntry` (`path`, `loc: canonical`, no images).
- [x] Experience entries and their images, the crawl-policy filter, and dedupe are unchanged; `SitemapEntry` stays internal to `sitemap.ts`.
- [x] The sitemap no longer imports `STATIC_PAGE_PATHS`, `staticPageAddress`, `DOWNLOADABLE_DOCUMENTS`, or `absoluteUrl` for the fixed list; unused imports are removed.
- [x] `sitemap.test.ts` and the cross-surface identity suite pass with their published expectations unchanged, including entry order and dedupe against Static pages.
- [x] `npm test -- --run`, `npm run type-check`, and `npm run lint` pass.
