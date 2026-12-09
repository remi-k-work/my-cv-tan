# 03: Prove frozen output after the identity cleanup

**What to build:** Confirm no residual wide "identity" name remains, prove the cross-surface agreement still holds, and run the full verification plan. No new ADR.

**Blocked by:** 02

**Status:** implemented

- [x] No reference to `ExperiencePageIdentity` or `experiencePageIdentity` remains under `src/`; `PageIdentity` is used only for the four glossary facts.
- [x] The **Page head** Static branch reads `staticPageIdentity` and `staticPageAddress` only; it does not import `staticPage` or translate `lead`.
- [x] The cross-surface identity suite still proves the four identity facts agree across **Page head**, **Structured-data graph**, **Twin**, sitemap, and **AI index** for every **Static page** and the sample **Experience**.
- [x] Published metadata, JSON-LD values, Twins, sitemap, **AI index**, statuses, and headers are unchanged.
- [x] Full verification plan passes: `npm test -- --run`, `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm run build`, and `git diff --check`.
- [x] No new ADR is added; the ADR-0003–0007 decisions are unchanged. ADR-0007's stale `ExperiencePageIdentity` name is updated to `ExperiencePageProjection`.
