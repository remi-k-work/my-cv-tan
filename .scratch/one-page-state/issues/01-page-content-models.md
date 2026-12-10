# 01: Move PageContent beside the Page head taxonomy

**What to build:** Move the `PageContent` union from `page-graphs.ts` to a new `src/features/document-head/domain/models.ts` so the Page head no longer imports its input type from the graph builder. No behavior changes.

**Blocked by:** None (can start after spec approval)

**Status:** implemented

- [x] Create `src/features/document-head/domain/models.ts` with the existing `PageContent` union unchanged.
- [x] Import `PageContent` from `./models` in `page-head.ts`; remove the `./page-graphs` type import.
- [x] Import `PageContent` from `./models` in `page-graphs.ts`; delete the local union.
- [x] Import `PageContent` from `../models` in `page-graphs.test.ts`.
- [x] Do not re-export `PageContent` from `page-graphs.ts`.
- [x] `npm test -- --run`, `npm run type-check`, and `npm run lint` pass.
