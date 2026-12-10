# 01: Give the Experience head a named identity

**What to build:** Add `experiencePageIdentity(address, experience, localizer): PageIdentity` to
`src/features/experience/domain/page-projection.ts`, composing `experiencePageReference` and `experienceDescription`
and taking the canonical from the address. Rewrite `experiencePageHead` to call it and read `input.experience`
directly, so `page-head.ts` no longer imports `experiencePageProjection`. Keep the projection whole for the Twin and
tests; touch nothing else. No new test file, ADR, or glossary term.

**Status:** implemented

- [x] `page-projection.ts` exports `experiencePageIdentity(address, experience, localizer): PageIdentity`, composing
      the reference and description.
- [x] `experiencePageHead` calls it, uses `input.experience` for content and image, and drops the
      `experiencePageProjection` import.
- [x] `experiencePageProjection`, `ExperiencePageProjection`, `pageHeadFor`, the Static arm, and `buildPageHead` are
      unchanged.
- [x] No behavior, output, or type changes: title, description, language, canonical, links, and social card are the
      same.
- [x] `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`,
      `npm run gt:check`, and `git diff --check` pass.
- [x] No new test file, ADR, or glossary term; the narrow-page-identity spec is not edited.