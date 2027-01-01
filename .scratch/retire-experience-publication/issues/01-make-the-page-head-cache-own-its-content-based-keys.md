# 01: Make the page-head cache own its content-based keys

Part of the [retire-experience-publication spec](../spec.md).

**What to build:** The per-localizer document-head page cache owns its own stable keys instead of relying on publication array identity. Each cached Page head is keyed by page kind plus the address's canonical and Twin URLs; the page content is stored alongside the head, and a lookup reuses the head only when the incoming content is value-equal via Effect `Equal`, replacing the entry otherwise. All page kinds — overview, education, contact, and experience — use this mechanism in an Effect `HashMap` inside the per-localizer closure. Root, not-found, unavailable, fallback, and indexability behavior, rendered metadata, links, and structured data stay unchanged. The overview head-cache test proves reuse across fresh but equal content arrays and rebuild on changed employment and changed portfolio groups; the detail alternate-address test stays.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] The page-head cache keys entries by page kind plus canonical and Twin URLs, stores page content with each head, and reuses a head only when stored content is value-equal to incoming content.
- [x] Changed overview employment, changed overview portfolio, changed education list, changed Experience content, or changed address rebuilds the cached head.
- [x] All page kinds use the same explicit cache mechanism, stored in an Effect `HashMap` per localizer, with no content-array WeakMap key or overview employment-identity special case.
- [x] Existing metadata, links, structured data, fallback, indexability, and per-match-chain `DocumentHead` resolution behavior are unchanged.
- [x] The overview head-cache test uses fresh equal arrays for reuse and separate changed-group rebuilds; the detail alternate-address test stays; existing domain and surface tests pass.
- [x] No new test harness, dependency, translation, ADR, or glossary change; typecheck, lint, and tests are green.

## Comments

- Implementation on 2027-01-01: replaced the per-localizer `WeakMap` and overview employment-identity special case in `src/features/document-head/domain/localized-heads.ts` with an Effect `HashMap` keyed by page type, canonical URL, and Twin URL; each entry stores the page content alongside the head and reuses the head only when `Equal.equals` matches the incoming content. Rewrote the overview head-cache test in `src/features/document-head/domain/__tests__/localized-heads.test.ts` to pass fresh value-equal arrays and separately changed employment and portfolio groups; the detail alternate-address test is unchanged. Verified `npm run type-check`, `npm run lint`, and `npx vp test run` (58 files, 274 tests).
