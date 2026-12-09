# 03: Prove frozen Discovery output and remove residual settings reads

**What to build:** Confirm no fixed-list settings read remains in the two **Discovery documents**, prove the cross-surface agreement still holds, and run the full verification plan. No new ADR.

**Blocked by:** 02

**Status:** implemented

- [x] Neither the sitemap nor the **AI index** reads `STATIC_PAGES`, `STATIC_PAGE_PATHS`, `staticPageAddress`, or `DOWNLOADABLE_DOCUMENTS` for the fixed list.
- [x] The education **Twin** still reads `DOWNLOADABLE_DOCUMENTS`; `STATIC_PAGES`, `staticPageAddress`, `DOWNLOADABLE_DOCUMENTS`, and `cvPdfHref` are unchanged.
- [x] The cross-surface identity suite still proves every Static page and Downloadable document advertised by the sitemap and **AI index** agrees with the **Page address**.
- [x] Published `sitemap.xml` and `llms.txt`, ordering, labels, summaries, URLs, crawl policy, robots, statuses, headers, and the education Twin are unchanged.
- [x] Full verification plan passes: `npm test -- --run`, `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm run build`, and `git diff --check`.
- [x] No new ADR is added; ADR-0003, ADR-0004, ADR-0005, ADR-0006, and ADR-0007 remain unchanged.
