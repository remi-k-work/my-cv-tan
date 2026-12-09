# 02: Rename the Experience page identity to an honest projection

**What to build:** Rename `ExperiencePageIdentity` / `experiencePageIdentity` to `ExperiencePageProjection` / `experiencePageProjection`. The bundle keeps its shape; only the name changes, so `PageIdentity` is the only value named "identity". Published Twins, heads, and graph stay unchanged.

**Blocked by:** 01

**Status:** implemented

- [x] `ExperiencePageProjection` replaces `ExperiencePageIdentity` in `src/features/experience/domain/models.ts` with the same shape: `ExperiencePageReference` plus `description`, `experience`, and `screenshot`.
- [x] `experiencePageProjection` replaces `experiencePageIdentity` in `src/features/experience/domain/page-identity.ts`; `experiencePageReference` and `experienceListing` are unchanged.
- [x] Call sites are updated: `src/features/document-head/domain/page-heads.ts`, `src/features/twins/domain/experience.ts`, `src/features/twins/services/twin-documents.ts`, `page-identity.test.ts`, `twins.test.ts`, and the cross-surface identity suite.
- [x] No reference to `ExperiencePageIdentity` or `experiencePageIdentity` remains under `src/`.
- [x] The page-identity, page-heads, Twins, and cross-surface suites pass with their published expectations unchanged.
- [x] `npm test -- --run`, `npm run type-check`, and `npm run lint` pass.
