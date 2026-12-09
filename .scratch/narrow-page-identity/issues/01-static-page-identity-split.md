# 01: Split the Static page identity from its copy projection

**What to build:** A narrow `staticPageIdentity` that returns only the four **Page identity** facts, used by the **Page head**; `staticPage` stays the copy projection for the **Twin** and composes the narrow builder. Published Static heads and Twins stay unchanged.

**Blocked by:** None (can start after spec approval)

**Status:** implemented

- [x] `staticPageIdentity(pagePath, localizer)` lives in `src/domain/pages.ts` and returns `PageIdentity`: canonical from `staticPageAddress`, localized title and description, localizer language.
- [x] `staticPage` returns the unchanged `StaticPageProjection` by composing `staticPageIdentity`, `staticPageAddress`, `type`, and the translated `lead`.
- [x] The **Page head** Static branch uses `staticPageIdentity` and `staticPageAddress`; it no longer imports `staticPage` and no longer derives `type` or translates `lead`.
- [x] `StaticPageProjection`, `staticPageAddress`, and `STATIC_PAGES` are otherwise unchanged.
- [x] `page-heads.test.ts` and the cross-surface identity suite pass with their published expectations unchanged.
- [x] `npm test -- --run` and `npm run type-check` pass.
