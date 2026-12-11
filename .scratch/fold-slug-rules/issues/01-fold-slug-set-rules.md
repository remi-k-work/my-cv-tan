# 01: Fold the slug-set rules into the localized Experience asset module

**What to build:** Move `slugSet`, `hasUniqueSlugs`, and `haveSameExperienceSlugs` out of `experience/domain/helpers.ts` and into `data/domain/assets.ts` as private functions behind the unchanged `localizedExperienceAsset` interface. Move the rule coverage to the asset seam, add the two missing publication-matrix cases, and replace the real-data test's production-rule import with a test-local oracle.

**Blocked by:** none

**Status:** implemented

- [x] `slugSet`, `hasUniqueSlugs`, and `haveSameExperienceSlugs` are private functions in `src/features/data/domain/assets.ts`; their names, signatures, and comments move verbatim.
- [x] `src/features/experience/domain/helpers.ts` no longer exports the three rules and drops its now-unused `HashSet` import; `experienceFromList` and every projection helper stay unchanged.
- [x] `localizedExperienceAsset` keeps its exact signature, `LocalizedAsset` shape, branch behavior, and publication matrix, including both-locales-withheld on pair disagreement or either-side duplication and one-sided uniqueness for a lone bundle.
- [x] The `ExperienceSlug` schema, `RESERVED_ROOT_SLUGS`, and the Experience path codec are untouched.
- [x] `src/features/experience/domain/__tests__/helpers.test.ts` no longer imports or directly tests `haveSameExperienceSlugs`; its remaining coverage is untouched.
- [x] `src/features/data/domain/__tests__/assets.test.ts` keeps its five existing cases and adds a duplicate-on-the-English-side case and an extra-slug-only-in-Polish case, both asserted through `localizedExperienceAsset`.
- [x] `src/features/data/services/__tests__/data.test.ts` no longer imports `haveSameExperienceSlugs`; it asserts both shipped bundles publish with the same unique slug identities using a test-local `Set` and sorted-array comparison.
- [x] No new module, adapter, service, Layer, registry, branded type, keyed map, ADR, or glossary term.
- [x] `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`, `npm run gt:check`, and `git diff --check` pass.

## Comments

- Design settled by grilling on 2026-12-11: publication policy is a Data invariant; scope is only the two slug-set rules; interface and failure matrix are frozen; tests move to the asset seam; `data.test.ts` gets an independent oracle.
- Verification on 2026-12-11: `type-check` clean; `test -- --run` 43 files / 162 tests passed; `lint` clean; `build` succeeded (client + server); `gt:validate` 103 entries; `gt:check` left `src/_gt` unchanged; `git diff --check` clean.
- Code review on 2026-12-11 (fixed point `811a7f9`): Standards axis clean; Spec axis faithful to the frozen contract, with this checklist as the only gap.
