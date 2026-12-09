# 01: Introduce the Discovery entry projection and serialize it in the AI index

**What to build:** One English-only **Discovery entry** projection of the fixed **Static pages** and **Downloadable documents**, and an **AI index** that serializes its `Pages` and `Optional` sections from it. Published `llms.txt` stays unchanged.

**Blocked by:** None (can start after spec approval)

**Status:** implemented

- [x] `src/features/discovery/domain/discovery-entries.ts` exports `DiscoveryEntry` and `DISCOVERY_ENTRIES`.
- [x] `DiscoveryEntry` is a union on `kind`: `"page"` entries carry `path`, `canonical`, `twinUrl`, `label`, and `summary`; `"document"` entries carry `path`, `canonical`, and `label`.
- [x] `DISCOVERY_ENTRIES` lists the three **Static pages** in settings order and the three **Downloadable documents** in list order, composing `staticPageAddress`, `STATIC_PAGES`, `DOWNLOADABLE_DOCUMENTS`, and `absoluteUrl`; English labels resolve through `SOURCE_LOCALIZER`.
- [x] The **AI index** `Pages` section maps the page entries through `aiIndexEntry` and the `Optional` section maps the document entries through `mdLink(label, canonical)`; text, order, and section placement are unchanged.
- [x] The **AI index** no longer reads `STATIC_PAGES`, `STATIC_PAGE_PATHS`, `staticPageAddress`, or `DOWNLOADABLE_DOCUMENTS`; unused imports are removed.
- [x] `ai-index.test.ts`, the cross-surface identity suite, and the sitemap suite pass with their published expectations unchanged.
- [x] `npm test -- --run` and `npm run type-check` pass.
